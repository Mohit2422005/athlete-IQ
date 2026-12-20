import {
  CALIBRATION_CONFIG,
  ExerciseCalibrationProfile,
} from '../config/calibration';
import {
  BodySide,
  PoseLandmark,
  SquatDiagnostics,
  SquatState,
  SquatStepResult,
} from '../types/pose';
import {
  calculateJointAngleDegStrict,
  ExponentialSmoother,
  MedianFilter,
  POSE_IDX,
  selectVisibleSquatSide,
} from './geometry';

export class SquatDetector {
  private profile: ExerciseCalibrationProfile;
  private state: SquatState = 'WAITING_FOR_STANDING';
  private validReps = 0;
  private invalidReps = 0;
  private medianFilter: MedianFilter;
  private smoother: ExponentialSmoother;
  private activeSide: BodySide | null = null;

  private baselineAngleDeg: number | null = null;
  private standingBuffer: number[] = [];
  private consecStandingFrames = 0;
  private consecDescendingFrames = 0;
  private consecBottomFrames = 0;
  private consecReversalFrames = 0;

  private repStartedAtMs: number | null = null;
  private bottomReachedAtMs: number | null = null;
  private lastAttemptEndedAtMs = -Infinity;
  private lastValidTrackingMs: number | null = null;

  private minKneeAngleDeg = 180;
  private currentRepMinAngleDeg = 180;
  private attemptStarted = false;
  private depthReached = false;
  private repCountedForCurrentAttempt = false;

  private lastRawAngleDeg: number | null = null;
  private lastFilteredAngleDeg: number | null = null;
  private lastLandmarkVisibility = 0;
  private lastTransition = 'INIT -> WAITING_FOR_STANDING';

  constructor(profile: ExerciseCalibrationProfile = CALIBRATION_CONFIG) {
    this.profile = profile;
    this.medianFilter = new MedianFilter(3);
    this.smoother = new ExponentialSmoother(Math.max(profile.smoothingAlpha, 0.6));
  }

  setProfile(profile: ExerciseCalibrationProfile): void {
    this.profile = profile;
    this.smoother = new ExponentialSmoother(Math.max(profile.smoothingAlpha, 0.6));
    this.reset();
  }

  /** Updates calibration thresholds without wiping current rep counters or standing baseline. */
  updateProfileLive(profile: ExerciseCalibrationProfile): void {
    this.profile = profile;
    this.smoother = new ExponentialSmoother(Math.max(profile.smoothingAlpha, 0.6));
  }

  reset(): void {
    this.state = 'WAITING_FOR_STANDING';
    this.validReps = 0;
    this.invalidReps = 0;
    this.medianFilter.reset();
    this.smoother.reset();
    this.activeSide = null;
    this.baselineAngleDeg = null;
    this.standingBuffer = [];
    this.consecStandingFrames = 0;
    this.consecDescendingFrames = 0;
    this.consecBottomFrames = 0;
    this.consecReversalFrames = 0;
    this.repStartedAtMs = null;
    this.bottomReachedAtMs = null;
    this.lastAttemptEndedAtMs = -Infinity;
    this.lastValidTrackingMs = null;
    this.minKneeAngleDeg = 180;
    this.currentRepMinAngleDeg = 180;
    this.attemptStarted = false;
    this.depthReached = false;
    this.repCountedForCurrentAttempt = false;
    this.lastRawAngleDeg = null;
    this.lastFilteredAngleDeg = null;
    this.lastLandmarkVisibility = 0;
    this.lastTransition = 'RESET -> WAITING_FOR_STANDING';
  }

  getSummary(): {
    validReps: number;
    invalidReps: number;
    minKneeAngleDeg: number;
    state: SquatState;
  } {
    return {
      validReps: this.validReps,
      invalidReps: this.invalidReps,
      minKneeAngleDeg: Math.round(this.minKneeAngleDeg),
      state: this.state,
    };
  }

  getDiagnostics(): SquatDiagnostics {
    return {
      activeSide: this.activeSide,
      rawKneeAngleDeg: this.lastRawAngleDeg !== null ? Math.round(this.lastRawAngleDeg) : null,
      filteredKneeAngleDeg:
        this.lastFilteredAngleDeg !== null ? Math.round(this.lastFilteredAngleDeg) : null,
      state: this.state,
      landmarkVisibility: Number(this.lastLandmarkVisibility.toFixed(2)),
      baselineAngleDeg:
        this.baselineAngleDeg !== null ? Math.round(this.baselineAngleDeg) : null,
      attemptStarted: this.attemptStarted,
      depthReached: this.depthReached,
      lastTransition: this.lastTransition,
      validReps: this.validReps,
      invalidReps: this.invalidReps,
    };
  }

  private transitionTo(nextState: SquatState, reason?: string): void {
    if (this.state !== nextState) {
      this.lastTransition = `${this.state} -> ${nextState}${reason ? ` (${reason})` : ''}`;
      this.state = nextState;
    }
  }

  private clearAttemptState(): void {
    this.repStartedAtMs = null;
    this.bottomReachedAtMs = null;
    this.currentRepMinAngleDeg = 180;
    this.attemptStarted = false;
    this.depthReached = false;
    this.repCountedForCurrentAttempt = false;
    this.consecDescendingFrames = 0;
    this.consecBottomFrames = 0;
    this.consecReversalFrames = 0;
  }

  private handleTrackingLoss(
    timestampMs: number,
    feedbackKey: 'trackingLost' | 'lowVisibility'
  ): SquatStepResult {
    // Prolonged tracking loss safely re-calibrates standing without ever counting a rep
    if (
      this.lastValidTrackingMs !== null &&
      timestampMs - this.lastValidTrackingMs >= this.profile.squat.trackingLossResetMs
    ) {
      this.medianFilter.reset();
      this.smoother.reset();
      this.activeSide = null;
      this.baselineAngleDeg = null;
      this.standingBuffer = [];
      this.consecStandingFrames = 0;
      this.clearAttemptState();
      this.transitionTo('WAITING_FOR_STANDING', 'prolonged tracking loss');
    }

    this.lastRawAngleDeg = null;
    this.lastFilteredAngleDeg = null;
    this.lastLandmarkVisibility = 0;

    return {
      state: this.state,
      validReps: this.validReps,
      invalidReps: this.invalidReps,
      kneeAngleDeg: null,
      activeSide: null,
      feedbackKey,
      event: 'none',
      diagnostics: this.getDiagnostics(),
    };
  }

  /**
   * Processes one frame of pose landmarks.
   * Requires standing calibration before arming in `READY`, sustained movement away from baseline,
   * and verified return to standing. Never converts tracking loss or static noise into reps.
   */
  step(
    landmarks: PoseLandmark[] | null,
    timestampMs: number,
    isTrackingValid = true,
    aspectRatio = 1
  ): SquatStepResult {
    if (!landmarks || !isTrackingValid) {
      return this.handleTrackingLoss(timestampMs, 'trackingLost');
    }

    const best = selectVisibleSquatSide(
      landmarks,
      this.profile.minLandmarkVisibility,
      this.activeSide,
      this.profile.sideSwitchHysteresis
    );
    if (!best) {
      return this.handleTrackingLoss(timestampMs, 'lowVisibility');
    }

    const side: BodySide = best.side;
    const hip = landmarks[side === 'left' ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP];
    const knee = landmarks[side === 'left' ? POSE_IDX.LEFT_KNEE : POSE_IDX.RIGHT_KNEE];
    const ankle = landmarks[side === 'left' ? POSE_IDX.LEFT_ANKLE : POSE_IDX.RIGHT_ANKLE];

    const rawAngle = calculateJointAngleDegStrict(hip, knee, ankle, aspectRatio, 0.02);
    if (rawAngle === null) {
      return this.handleTrackingLoss(timestampMs, 'lowVisibility');
    }

    this.activeSide = side;
    this.lastValidTrackingMs = timestampMs;
    this.lastLandmarkVisibility = best.minJointVisibility;
    this.lastRawAngleDeg = rawAngle;

    const denoised = this.medianFilter.next(rawAngle);
    const angle = this.smoother.next(denoised);
    this.lastFilteredAngleDeg = angle;

    const cfg = this.profile.squat;
    let feedbackKey: string | null = null;
    let event: 'none' | 'valid_rep' | 'invalid_rep' = 'none';

    if (this.attemptStarted) {
      if (angle < this.minKneeAngleDeg) this.minKneeAngleDeg = angle;
      if (angle < this.currentRepMinAngleDeg) this.currentRepMinAngleDeg = angle;
    }

    const isStandingAngle = angle >= cfg.standingMinAngleDeg;

    switch (this.state) {
      case 'WAITING_FOR_STANDING': {
        if (isStandingAngle) {
          this.consecStandingFrames += 1;
          this.standingBuffer.push(angle);
          if (this.standingBuffer.length > cfg.standingCalibrationFrames) {
            this.standingBuffer.shift();
          }

          if (this.consecStandingFrames >= cfg.standingCalibrationFrames) {
            const spread =
              Math.max(...this.standingBuffer) - Math.min(...this.standingBuffer);
            if (spread <= cfg.maxStandingNoiseDeg) {
              const mean =
                this.standingBuffer.reduce((sum, v) => sum + v, 0) /
                this.standingBuffer.length;
              this.baselineAngleDeg = mean;
              this.clearAttemptState();
              this.transitionTo('READY', 'standing calibrated');
            }
          }
        } else {
          this.consecStandingFrames = 0;
          this.standingBuffer = [];
        }
        break;
      }

      case 'READY': {
        const baseline = this.baselineAngleDeg ?? cfg.standingMinAngleDeg;
        const pastCooldown = timestampMs - this.lastAttemptEndedAtMs >= cfg.repCooldownMs;
        const droppedEnoughFromBaseline =
          baseline - angle >= cfg.minDescentFromBaselineDeg;

        if (isStandingAngle) {
          this.consecDescendingFrames = 0;
          // Gently adapt standing baseline to natural posture shifts without absorbing squats
          this.baselineAngleDeg = 0.95 * baseline + 0.05 * angle;
        } else if (
          pastCooldown &&
          angle < cfg.descendingStartAngleDeg &&
          droppedEnoughFromBaseline
        ) {
          this.consecDescendingFrames += 1;
          if (this.consecDescendingFrames >= cfg.minDescentFrames) {
            this.attemptStarted = true;
            this.depthReached = false;
            this.repCountedForCurrentAttempt = false;
            this.repStartedAtMs = timestampMs;
            this.bottomReachedAtMs = null;
            this.currentRepMinAngleDeg = angle;
            this.consecStandingFrames = 0;
            this.consecBottomFrames = 0;
            this.transitionTo('DESCENDING', 'sustained descent from standing');
          }
        } else {
          this.consecDescendingFrames = 0;
        }
        break;
      }

      case 'DESCENDING': {
        if (angle <= cfg.bottomMaxAngleDeg) {
          this.consecBottomFrames += 1;
          this.consecStandingFrames = 0;
          if (this.consecBottomFrames >= cfg.minBottomFrames) {
            this.depthReached = true;
            this.bottomReachedAtMs = timestampMs;
            this.transitionTo('BOTTOM_REACHED', 'target depth sustained');
          }
        } else if (isStandingAngle) {
          this.consecBottomFrames = 0;
          this.consecStandingFrames += 1;

          if (this.consecStandingFrames >= cfg.minStandingReturnFrames) {
            const attemptMs =
              this.repStartedAtMs !== null ? timestampMs - this.repStartedAtMs : 0;
            const genuineIncompleteAttempt =
              !this.repCountedForCurrentAttempt &&
              this.attemptStarted &&
              !this.depthReached &&
              this.currentRepMinAngleDeg <= cfg.halfSquatTriggerMaxAngleDeg &&
              attemptMs >= cfg.minAttemptDurationMs;

            if (genuineIncompleteAttempt) {
              this.invalidReps += 1;
              this.repCountedForCurrentAttempt = true;
              this.lastAttemptEndedAtMs = timestampMs;
              feedbackKey = 'squatDeeper';
              event = 'invalid_rep';
            }

            this.clearAttemptState();
            this.transitionTo('READY', genuineIncompleteAttempt ? 'half squat rejected' : 'micro-bend ignored');
          }
        } else {
          this.consecBottomFrames = 0;
          this.consecStandingFrames = 0;
        }
        break;
      }

      case 'BOTTOM_REACHED': {
        const heldLongEnough =
          this.bottomReachedAtMs !== null &&
          timestampMs - this.bottomReachedAtMs >= cfg.minBottomHoldMs;

        if (heldLongEnough && angle > cfg.ascendingExitAngleDeg) {
          this.consecStandingFrames = 0;
          this.consecReversalFrames = 0;
          this.transitionTo('ASCENDING', 'rising from depth');
        }
        break;
      }

      case 'ASCENDING': {
        if (isStandingAngle) {
          this.consecStandingFrames += 1;
          this.consecReversalFrames = 0;

          if (
            this.consecStandingFrames >= cfg.minStandingReturnFrames &&
            !this.repCountedForCurrentAttempt
          ) {
            this.validReps += 1;
            this.repCountedForCurrentAttempt = true;
            this.lastAttemptEndedAtMs = timestampMs;
            feedbackKey = 'goodRep';
            event = 'valid_rep';
            this.clearAttemptState();
            this.transitionTo('COMPLETED', 'stable return to standing');
          }
        } else if (
          angle <= cfg.bottomMaxAngleDeg ||
          (this.repStartedAtMs !== null && timestampMs - this.repStartedAtMs > cfg.maxRepDurationMs)
        ) {
          this.consecStandingFrames = 0;
          this.consecReversalFrames += 1;
          const timedOut =
            this.repStartedAtMs !== null && timestampMs - this.repStartedAtMs > cfg.maxRepDurationMs;

          if ((this.consecReversalFrames >= 2 || timedOut) && !this.repCountedForCurrentAttempt) {
            this.invalidReps += 1;
            this.repCountedForCurrentAttempt = true;
            this.lastAttemptEndedAtMs = timestampMs;
            feedbackKey = 'standUpFully';
            event = 'invalid_rep';
            this.clearAttemptState();
            this.standingBuffer = [];
            this.consecStandingFrames = 0;
            this.transitionTo('WAITING_FOR_STANDING', 'incomplete return rejected');
          }
        } else {
          this.consecStandingFrames = 0;
          this.consecReversalFrames = 0;
        }
        break;
      }

      case 'COMPLETED': {
        const cooldownElapsed =
          timestampMs - this.lastAttemptEndedAtMs >= cfg.repCooldownMs;
        if (isStandingAngle) {
          this.consecStandingFrames += 1;
          if (cooldownElapsed && this.consecStandingFrames >= cfg.minStandingReturnFrames) {
            this.baselineAngleDeg = 0.9 * (this.baselineAngleDeg ?? angle) + 0.1 * angle;
            this.transitionTo('READY', 're-armed after cooldown');
          }
        } else {
          this.consecStandingFrames = 0;
        }
        break;
      }
    }

    return {
      state: this.state,
      validReps: this.validReps,
      invalidReps: this.invalidReps,
      kneeAngleDeg: Math.round(angle),
      activeSide: side,
      feedbackKey,
      event,
      diagnostics: this.getDiagnostics(),
    };
  }
}
