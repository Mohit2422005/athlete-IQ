import {
  CALIBRATION_CONFIG,
  ExerciseCalibrationProfile,
} from '../config/calibration';
import { BodySide, PoseLandmark, SitupState, SitupStepResult } from '../types/pose';
import {
  calculateJointAngleDeg,
  ExponentialSmoother,
  POSE_IDX,
  selectBestSide,
} from './geometry';

export class SitupDetector {
  private profile: ExerciseCalibrationProfile;
  private state: SitupState = 'WAITING';
  private validReps = 0;
  private invalidReps = 0;
  private smoother: ExponentialSmoother;
  private activeSide: BodySide | null = null;
  private topReachedAtMs: number | null = null;
  private repStartedAtMs: number | null = null;
  private lastCompletedAtMs = -Infinity;
  private minHipAngleDeg = 180;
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
    this.topReachedAtMs = null;
    this.repStartedAtMs = null;
    this.lastCompletedAtMs = -Infinity;
    this.minHipAngleDeg = 180;
    this.currentRepMinAngleDeg = 180;
  }

  getSummary(): { validReps: number; invalidReps: number; minHipAngleDeg: number; state: SitupState } {
    return {
      validReps: this.validReps,
      invalidReps: this.invalidReps,
      minHipAngleDeg: Math.round(this.minHipAngleDeg),
      state: this.state,
    };
  }

  /**
   * Side-view sit-up state machine using Shoulder-Hip-Knee angle.
   */
  step(
    landmarks: PoseLandmark[] | null,
    timestampMs: number,
    isTrackingValid = true,
    aspectRatio = 1
  ): SitupStepResult {
    if (!landmarks || !isTrackingValid) {
      return {
        state: this.state,
        validReps: this.validReps,
        invalidReps: this.invalidReps,
        hipAngleDeg: null,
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
        hipAngleDeg: null,
        activeSide: null,
        feedbackKey: 'lowVisibility',
        event: 'none',
      };
    }

    const side: BodySide = best.side;
    this.activeSide = side;
    const shoulder = landmarks[side === 'left' ? POSE_IDX.LEFT_SHOULDER : POSE_IDX.RIGHT_SHOULDER];
    const hip = landmarks[side === 'left' ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP];
    const knee = landmarks[side === 'left' ? POSE_IDX.LEFT_KNEE : POSE_IDX.RIGHT_KNEE];

    const rawAngle = calculateJointAngleDeg(shoulder, hip, knee, aspectRatio);
    const angle = this.smoother.next(rawAngle);

    const cfg = this.profile.situp;
    let feedbackKey: string | null = null;
    let event: 'none' | 'valid_rep' | 'invalid_rep' = 'none';

    if (this.state !== 'WAITING') {
      if (angle < this.minHipAngleDeg) this.minHipAngleDeg = angle;
      if (angle < this.currentRepMinAngleDeg) this.currentRepMinAngleDeg = angle;
    }

    switch (this.state) {
      case 'WAITING': {
        if (
          angle < cfg.liftingStartAngleDeg &&
          timestampMs - this.lastCompletedAtMs >= cfg.repCooldownMs
        ) {
          this.state = 'LIFTING';
          this.repStartedAtMs = timestampMs;
          this.topReachedAtMs = null;
          this.currentRepMinAngleDeg = angle;
        }
        break;
      }

      case 'LIFTING': {
        if (angle <= cfg.topMaxAngleDeg) {
          this.state = 'COMPLETED_TOP';
          this.topReachedAtMs = timestampMs;
        } else if (angle >= cfg.lyingMinAngleDeg) {
          if (this.currentRepMinAngleDeg <= cfg.halfSitupTriggerMaxAngleDeg) {
            this.invalidReps += 1;
            feedbackKey = 'liftTorsoHigher';
            event = 'invalid_rep';
          }
          this.state = 'WAITING';
          this.repStartedAtMs = null;
          this.currentRepMinAngleDeg = 180;
        }
        break;
      }

      case 'COMPLETED_TOP': {
        const held =
          this.topReachedAtMs !== null && timestampMs - this.topReachedAtMs >= cfg.minTopHoldMs;
        if (angle > cfg.returningExitAngleDeg && held) {
          this.state = 'RETURNING';
        }
        break;
      }

      case 'RETURNING': {
        if (angle >= cfg.lyingMinAngleDeg) {
          this.state = 'COMPLETED';
          this.validReps += 1;
          this.lastCompletedAtMs = timestampMs;
          this.repStartedAtMs = null;
          this.currentRepMinAngleDeg = 180;
          feedbackKey = 'goodRep';
          event = 'valid_rep';
        } else if (
          angle <= cfg.topMaxAngleDeg ||
          (this.repStartedAtMs !== null && timestampMs - this.repStartedAtMs > cfg.maxRepDurationMs)
        ) {
          this.invalidReps += 1;
          this.state = 'WAITING';
          this.repStartedAtMs = null;
          this.currentRepMinAngleDeg = 180;
          feedbackKey = 'returnToMat';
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
      hipAngleDeg: Math.round(angle),
      activeSide: side,
      feedbackKey,
      event,
    };
  }
}
