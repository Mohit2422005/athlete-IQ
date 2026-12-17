import { POSE_IDX } from '../../src/engine/geometry';
import { PoseLandmark } from '../../src/types/pose';

/**
 * TEST DATA ONLY: Generates a synthetic 33-landmark pose frame with controllable
 * knee angle, hip angle, ankle Y height, and hip X position.
 */
export function makeSyntheticPose(options?: {
  kneeAngleDeg?: number;
  hipAngleDeg?: number;
  ankleY?: number;
  hipX?: number;
  visibility?: number;
}): PoseLandmark[] {
  const vis = options?.visibility ?? 0.95;
  const ankleY = options?.ankleY ?? 0.88;
  const hipX = options?.hipX ?? 0.5;
  const kneeAngleDeg = options?.kneeAngleDeg ?? 175;
  const hipAngleDeg = options?.hipAngleDeg ?? 160;

  const lm: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: hipX,
    y: 0.5,
    z: 0,
    visibility: vis,
  }));

  // Place nose and wrists in valid bounds
  lm[POSE_IDX.NOSE] = { x: hipX, y: 0.14, z: 0, visibility: vis };
  lm[POSE_IDX.LEFT_WRIST] = { x: hipX - 0.05, y: 0.45, z: 0, visibility: vis };
  lm[POSE_IDX.RIGHT_WRIST] = { x: hipX + 0.05, y: 0.45, z: 0, visibility: vis };

  // Knee at fixed reference, ankle below knee, hip rotated by kneeAngleDeg around knee
  const knee = { x: hipX, y: ankleY - 0.2, z: 0, visibility: vis };
  const ankle = { x: hipX, y: ankleY, z: 0, visibility: vis };

  // Vector knee->ankle is (0, +0.2) (pointing down).
  // To form interior angle `kneeAngleDeg` at knee with vector knee->hip:
  const rad = (kneeAngleDeg * Math.PI) / 180;
  const thighLen = 0.2;
  const hip = {
    x: knee.x + thighLen * Math.sin(rad),
    y: knee.y + thighLen * Math.cos(rad),
    z: 0,
    visibility: vis,
  };

  // Shoulder positioned relative to hip->knee vector using hipAngleDeg
  const hkX = knee.x - hip.x;
  const hkY = knee.y - hip.y;
  const hkAngle = Math.atan2(hkY, hkX);
  const hsAngle = hkAngle - (hipAngleDeg * Math.PI) / 180;
  const torsoLen = 0.22;
  const shoulder = {
    x: hip.x + torsoLen * Math.cos(hsAngle),
    y: hip.y + torsoLen * Math.sin(hsAngle),
    z: 0,
    visibility: vis,
  };

  for (const idx of [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER]) {
    lm[idx] = { ...shoulder };
  }
  for (const idx of [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP]) {
    lm[idx] = { ...hip };
  }
  for (const idx of [POSE_IDX.LEFT_KNEE, POSE_IDX.RIGHT_KNEE]) {
    lm[idx] = { ...knee };
  }
  for (const idx of [POSE_IDX.LEFT_ANKLE, POSE_IDX.RIGHT_ANKLE]) {
    lm[idx] = { ...ankle };
  }

  return lm;
}
