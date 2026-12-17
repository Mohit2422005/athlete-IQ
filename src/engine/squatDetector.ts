import {
  CALIBRATION_CONFIG,
  ExerciseCalibrationProfile,
} from '../config/calibration';
import { BodySide, PoseLandmark, SquatState, SquatStepResult } from '../types/pose';
import {
  calculateJointAngleDeg,
  ExponentialSmoother,
  POSE_IDX,
  selectBestSide,
} from './geometry';

export class SquatDetector {
  private profile: ExerciseCalibrationProfile;
  private state: SquatState = 'WAITING';
  private validReps = 0;
  private invalidReps = 0;
  private smoother: ExponentialSmoother;
  private activeSide: BodySide | null = null;
  private bottomReachedAtMs: number | null = null;
  private repStartedAtMs: number | null = null;
  private lastCompletedAtMs = -Infinity;
  private minKneeAngleDeg = 180;
  private currentRepMinAngleDeg = 180;

  constructor(profile: ExerciseCalibrationProfile = CALIBRATION_CONFIG) {
    this.profile = profile;
    this.smoother = new ExponentialSmoother(profile.smoothingAlpha);
  }

  setProfile(profile: ExerciseCalibrationProfile): void {
    this.profile = profile;
    this.smoother = new ExponentialSmoother(profile.smoothingAlpha);
    this.reset();
  }

  reset(): void {
    this.state = 'WAITING';
    this.validReps = 0;
    this.invalidReps = 0;
    this.smoother.reset();
    this.activeSide = null;
    this.bottomReachedAtMs = null;
    this.repStartedAtMs = null;
    this.lastCompletedAtMs = -Infinity;
    this.minKneeAngleDeg = 180;
    this.currentRepMinAngleDeg = 180;
  }

  getSummary(): { validReps: number; invalidReps: number; minKneeAngleDeg: number; state: SquatState } {
    return {
      validReps: this.validReps,
      invalidReps: this.invalidReps,
      minKneeAngleDeg: Math.round(this.minKneeAngleDeg),
      state: this.state,
    };
  }

  /**
   * Processes one frame of pose landmarks.
   * When `isTrackingValid` is false, state transitions are paused to prevent false repetitions.
   */
  step(
    landmarks: PoseLandmark[] | null,
    timestampMs: number,
    isTrackingValid = true,
    aspectRatio = 1
  ): SquatStepResult {
    if (!landmarks || !isTrackingValid) {
      return {
        state: this.state,
        validReps: this.validReps,
        invalidReps: this.invalidReps,
        kneeAngleDeg: null,
        activeSide: null,
        feedbackKey: 'trackingLost',
        event: 'none',
      };
    }

    const best = selectBestSide(
      landmarks,
      this.profile.minLandmarkVisibility,
      this.activeSide,
      this.profile.sideSwitchHysteresis
    );
    if (!best) {
      return {
        state: this.state,
        validReps: this.validReps,
        invalidReps: this.invalidReps,
        kneeAngleDeg: null,
        activeSide: null,
        feedbackKey: 'lowVisibility',
        event: 'none',
      };
    }

    const side: BodySide = best.side;
    this.activeSide = side;
    const hip = landmarks[side === 'left' ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP];
    const knee = landmarks[side === 'left' ? POSE_IDX.LEFT_KNEE : POSE_IDX.RIGHT_KNEE];
    const ankle = landmarks[side === 'left' ? POSE_IDX.LEFT_ANKLE : POSE_IDX.RIGHT_ANKLE];

    const rawAngle = calculateJointAngleDeg(hip, knee, ankle, aspectRatio);
    const angle = this.smoother.next(rawAngle);

    const cfg = this.profile.squat;
    let feedbackKey: string | null = null;
    let event: 'none' | 'valid_rep' | 'invalid_rep' = 'none';

    if (this.state !== 'WAITING') {
      if (angle < this.minKneeAngleDeg) this.minKneeAngleDeg = angle;
      if (angle < this.currentRepMinAngleDeg) this.currentRepMinAngleDeg = angle;
    }

    switch (this.state) {
      case 'WAITING': {
        if (
          angle < cfg.descendingStartAngleDeg &&
          timestampMs - this.lastCompletedAtMs >= cfg.repCooldownMs
        ) {
          this.state = 'DESCENDING';
          this.repStartedAtMs = timestampMs;
          this.bottomReachedAtMs = null;
          this.currentRepMinAngleDeg = angle;
        }
        break;
      }

      case 'DESCENDING': {
        if (angle <= cfg.bottomMaxAngleDeg) {
          this.state = 'BOTTOM_REACHED';
          this.bottomReachedAtMs = timestampMs;
        } else if (angle >= cfg.standingMinAngleDeg) {
          // Ignore tiny standing posture micro-bends; only flag meaningful partial squats
          if (this.currentRepMinAngleDeg <= cfg.halfSquatTriggerMaxAngleDeg) {
            this.invalidReps += 1;
            feedbackKey = 'squatDeeper';
            event = 'invalid_rep';
          }
          this.state = 'WAITING';
          this.repStartedAtMs = null;
          this.currentRepMinAngleDeg = 180;
        }
        break;
      }

      case 'BOTTOM_REACHED': {
        const heldLongEnough =
          this.bottomReachedAtMs !== null &&
          timestampMs - this.bottomReachedAtMs >= cfg.minBottomHoldMs;

        if (angle > cfg.ascendingExitAngleDeg && heldLongEnough) {
          this.state = 'ASCENDING';
        }
        break;
      }

      case 'ASCENDING': {
        if (angle >= cfg.standingMinAngleDeg) {
          this.state = 'COMPLETED';
          this.validReps += 1;
          this.lastCompletedAtMs = timestampMs;
          this.repStartedAtMs = null;
          this.currentRepMinAngleDeg = 180;
          feedbackKey = 'goodRep';
          event = 'valid_rep';
        } else if (
          angle <= cfg.bottomMaxAngleDeg ||
          (this.repStartedAtMs !== null && timestampMs - this.repStartedAtMs > cfg.maxRepDurationMs)
        ) {
          this.invalidReps += 1;
          this.state = 'WAITING';
          this.repStartedAtMs = null;
          this.currentRepMinAngleDeg = 180;
          feedbackKey = 'standUpFully';
          event = 'invalid_rep';
        }
        break;
      }

      case 'COMPLETED': {
        if (timestampMs - this.lastCompletedAtMs >= cfg.repCooldownMs) {
          this.state = 'WAITING';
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
    };
  }
}
