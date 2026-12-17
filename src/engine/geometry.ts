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

export function isValidLandmark(lm: PoseLandmark | undefined): lm is PoseLandmark {
  return Boolean(
    lm &&
      Number.isFinite(lm.x) &&
      Number.isFinite(lm.y) &&
      lm.x >= -0.05 &&
      lm.x <= 1.05 &&
      lm.y >= -0.05 &&
      lm.y <= 1.05
  );
}

/**
 * Strict interior angle calculation at vertex `b` formed by vectors `a - b` and `c - b`.
 * Returns `null` if coordinates are invalid/missing or segments collapse to zero length.
 */
export function calculateJointAngleDegStrict(
  a: PoseLandmark | undefined,
  b: PoseLandmark | undefined,
  c: PoseLandmark | undefined,
  aspectRatio = 1,
  minSegmentLength = 1e-6
): number | null {
  if (!isValidLandmark(a) || !isValidLandmark(b) || !isValidLandmark(c)) {
    return null;
  }
  const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;

  const abx = (a.x - b.x) * safeAspect;
  const aby = a.y - b.y;
  const cbx = (c.x - b.x) * safeAspect;
  const cby = c.y - b.y;

  const magAB = Math.hypot(abx, aby);
  const magCB = Math.hypot(cbx, cby);
  if (magAB < minSegmentLength || magCB < minSegmentLength) {
    return null;
  }

  const dot = abx * cbx + aby * cby;
  const cosTheta = Math.max(-1, Math.min(1, dot / (magAB * magCB)));
  const deg = (Math.acos(cosTheta) * 180) / Math.PI;
  return Number.isFinite(deg) ? deg : null;
}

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
  return calculateJointAngleDegStrict(a, b, c, aspectRatio, 1e-6) ?? 180;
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
 * Evaluates a candidate leg (hip, knee, ankle) ensuring EACH individual joint meets
 * `minVisibility`, valid bounds, and non-collapsed bone length before allowing side selection.
 */
function evaluateLegChain(
  landmarks: PoseLandmark[],
  side: BodySide,
  minVisibility: number
): { valid: boolean; avgVisibility: number; minJointVisibility: number } {
  const hip = landmarks[side === 'left' ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP];
  const knee = landmarks[side === 'left' ? POSE_IDX.LEFT_KNEE : POSE_IDX.RIGHT_KNEE];
  const ankle = landmarks[side === 'left' ? POSE_IDX.LEFT_ANKLE : POSE_IDX.RIGHT_ANKLE];

  if (!isValidLandmark(hip) || !isValidLandmark(knee) || !isValidLandmark(ankle)) {
    return { valid: false, avgVisibility: 0, minJointVisibility: 0 };
  }

  const hipVis = getVisibility(hip);
  const kneeVis = getVisibility(knee);
  const ankleVis = getVisibility(ankle);
  const minJointVisibility = Math.min(hipVis, kneeVis, ankleVis);
  const avgVisibility = (hipVis + kneeVis + ankleVis) / 3;

  if (minJointVisibility < minVisibility) {
    return { valid: false, avgVisibility, minJointVisibility };
  }

  const thighLen = Math.hypot(hip.x - knee.x, hip.y - knee.y);
  const shinLen = Math.hypot(ankle.x - knee.x, ankle.y - knee.y);
  if (thighLen < 0.03 || shinLen < 0.03) {
    return { valid: false, avgVisibility, minJointVisibility };
  }

  return { valid: true, avgVisibility, minJointVisibility };
}

/**
 * Selects the best body side specifically for lower-body squat evaluation:
 * requires individual hip, knee, and ankle visibility >= `minVisibility` on the selected side,
 * preventing desk-occluded/hallucinated ankles from skewing knee angle calculations.
 */
export function selectVisibleSquatSide(
  landmarks: PoseLandmark[],
  minVisibility = CALIBRATION_CONFIG.minLandmarkVisibility,
  previousSide: BodySide | null = null,
  hysteresis = CALIBRATION_CONFIG.sideSwitchHysteresis
): { side: BodySide; avgVisibility: number; minJointVisibility: number } | null {
  if (landmarks.length < 29) return null;

  const left = evaluateLegChain(landmarks, 'left', minVisibility);
  const right = evaluateLegChain(landmarks, 'right', minVisibility);

  if (!left.valid && !right.valid) return null;
  if (left.valid && !right.valid) {
    return { side: 'left', avgVisibility: left.avgVisibility, minJointVisibility: left.minJointVisibility };
  }
  if (right.valid && !left.valid) {
    return { side: 'right', avgVisibility: right.avgVisibility, minJointVisibility: right.minJointVisibility };
  }

  if (previousSide === 'left' && right.avgVisibility < left.avgVisibility + hysteresis) {
    return { side: 'left', avgVisibility: left.avgVisibility, minJointVisibility: left.minJointVisibility };
  }
  if (previousSide === 'right' && left.avgVisibility < right.avgVisibility + hysteresis) {
    return { side: 'right', avgVisibility: right.avgVisibility, minJointVisibility: right.minJointVisibility };
  }

  return left.avgVisibility >= right.avgVisibility
    ? { side: 'left', avgVisibility: left.avgVisibility, minJointVisibility: left.minJointVisibility }
    : { side: 'right', avgVisibility: right.avgVisibility, minJointVisibility: right.minJointVisibility };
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

/**
 * Sliding-window median filter to suppress isolated single-frame MediaPipe teleport spikes.
 */
export class MedianFilter {
  private window: number[] = [];
  private readonly size: number;

  constructor(size = 3) {
    this.size = Math.max(1, size);
  }

  next(value: number): number {
    this.window.push(value);
    if (this.window.length > this.size) {
      this.window.shift();
    }
    const sorted = [...this.window].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }

  reset(): void {
    this.window = [];
  }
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
