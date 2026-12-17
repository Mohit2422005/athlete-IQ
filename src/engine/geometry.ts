import { CALIBRATION_CONFIG } from '../config/calibration';
import { BodySide, PoseLandmark } from '../types/pose';

/** MediaPipe Pose landmark indices used in biomechanics calculations. */
export const POSE_IDX = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

/**
 * Computes the interior angle (in degrees, 0..180) at vertex `b` formed by segments `a-b` and `c-b`.
 * Pass `aspectRatio = width / height` when coordinates are normalized [0..1] on non-square video frames.
 */
export function calculateJointAngleDeg(
  a: PoseLandmark,
  b: PoseLandmark,
  c: PoseLandmark,
  aspectRatio = 1
): number {
  const abx = (a.x - b.x) * aspectRatio;
  const aby = a.y - b.y;
  const cbx = (c.x - b.x) * aspectRatio;
  const cby = c.y - b.y;

  const magAB = Math.hypot(abx, aby);
  const magCB = Math.hypot(cbx, cby);
  if (magAB < 1e-6 || magCB < 1e-6) {
    return 180;
  }

  const dot = abx * cbx + aby * cby;
  const cosTheta = Math.max(-1, Math.min(1, dot / (magAB * magCB)));
  return (Math.acos(cosTheta) * 180) / Math.PI;
}

export function midpoint(a: PoseLandmark, b: PoseLandmark): PoseLandmark {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: (a.z + b.z) / 2,
    visibility: Math.min(a.visibility ?? 1, b.visibility ?? 1),
  };
}

export function getVisibility(lm: PoseLandmark | undefined): number {
  if (!lm) return 0;
  return lm.visibility ?? 1;
}

/**
 * Selects the more visible body side (left vs right) using shoulder, hip, knee, and ankle visibility,
 * with hysteresis against `previousSide` to prevent noisy mid-rep side flipping.
 */
export function selectBestSide(
  landmarks: PoseLandmark[],
  minVisibility = CALIBRATION_CONFIG.minLandmarkVisibility,
  previousSide: BodySide | null = null,
  hysteresis = CALIBRATION_CONFIG.sideSwitchHysteresis
): { side: BodySide; avgVisibility: number } | null {
  if (landmarks.length < 29) return null;

  const leftVis =
    (getVisibility(landmarks[POSE_IDX.LEFT_SHOULDER]) +
      getVisibility(landmarks[POSE_IDX.LEFT_HIP]) +
      getVisibility(landmarks[POSE_IDX.LEFT_KNEE]) +
      getVisibility(landmarks[POSE_IDX.LEFT_ANKLE])) /
    4;

  const rightVis =
    (getVisibility(landmarks[POSE_IDX.RIGHT_SHOULDER]) +
      getVisibility(landmarks[POSE_IDX.RIGHT_HIP]) +
      getVisibility(landmarks[POSE_IDX.RIGHT_KNEE]) +
      getVisibility(landmarks[POSE_IDX.RIGHT_ANKLE])) /
    4;

  if (leftVis < minVisibility && rightVis < minVisibility) {
    return null;
  }

  if (previousSide === 'left' && leftVis >= minVisibility && rightVis < leftVis + hysteresis) {
    return { side: 'left', avgVisibility: leftVis };
  }
  if (previousSide === 'right' && rightVis >= minVisibility && leftVis < rightVis + hysteresis) {
    return { side: 'right', avgVisibility: rightVis };
  }

  return leftVis >= rightVis
    ? { side: 'left', avgVisibility: leftVis }
    : { side: 'right', avgVisibility: rightVis };
}

export class ExponentialSmoother {
  private current: number | null = null;
  private readonly alpha: number;

  constructor(alpha: number = CALIBRATION_CONFIG.smoothingAlpha) {
    this.alpha = alpha;
  }

  next(value: number): number {
    if (this.current === null) {
      this.current = value;
    } else {
      this.current = this.alpha * value + (1 - this.alpha) * this.current;
    }
    return this.current;
  }

  reset(): void {
    this.current = null;
  }
}
