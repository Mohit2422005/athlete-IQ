import { describe, expect, it } from 'vitest';
import {
  calculateJointAngleDeg,
  calculateJointAngleDegStrict,
  ExponentialSmoother,
  MedianFilter,
  POSE_IDX,
  selectBestSide,
  selectVisibleSquatSide,
} from '../src/engine/geometry';
import { makeSyntheticPose } from './fixtures/syntheticLandmarks';

describe('geometry (TEST DATA)', () => {
  it('computes 90, 180, and 45 degree joint angles accurately', () => {
    const a = { x: 0, y: 1, z: 0 };
    const b = { x: 0, y: 0, z: 0 };
    const c90 = { x: 1, y: 0, z: 0 };
    const c180 = { x: 0, y: -1, z: 0 };
    const c45 = { x: 1, y: 1, z: 0 };

    expect(calculateJointAngleDeg(a, b, c90)).toBeCloseTo(90, 3);
    expect(calculateJointAngleDeg(a, b, c180)).toBeCloseTo(180, 3);
    expect(calculateJointAngleDeg(a, b, c45)).toBeCloseTo(45, 3);
  });

  it('rejects non-finite or collapsed joint coordinates via strict angle check', () => {
    expect(
      calculateJointAngleDegStrict(
        { x: Number.NaN, y: 0.2, z: 0 },
        { x: 0.5, y: 0.5, z: 0 },
        { x: 0.5, y: 0.8, z: 0 }
      )
    ).toBeNull();
    expect(
      calculateJointAngleDegStrict(
        { x: 0.5, y: 0.5, z: 0 },
        { x: 0.5, y: 0.5, z: 0 },
        { x: 0.5, y: 0.8, z: 0 },
        1,
        0.02
      )
    ).toBeNull();
  });

  it('applies aspectRatio scaling for non-square video frames', () => {
    // On a 2:1 frame, dx = 0.5 and dy = 1.0 represent equal pixel lengths -> 45 deg
    const a = { x: 0, y: 1, z: 0 };
    const b = { x: 0, y: 0, z: 0 };
    const c = { x: 0.5, y: 1, z: 0 };
    expect(calculateJointAngleDeg(a, b, c, 2)).toBeCloseTo(45, 2);
  });

  it('smooths noisy step changes via EMA and strips single-frame spikes via MedianFilter', () => {
    const smoother = new ExponentialSmoother(0.5);
    expect(smoother.next(100)).toBe(100);
    expect(smoother.next(120)).toBe(110);
    expect(smoother.next(120)).toBe(115);

    const median = new MedianFilter(3);
    expect(median.next(172)).toBe(172);
    expect(median.next(85)).toBe(172);
    expect(median.next(171)).toBe(171);
  });

  it('rejects squat leg side when ankle visibility is low even if upper body is high', () => {
    const pose = makeSyntheticPose({ visibility: 0.95 });
    pose[POSE_IDX.LEFT_ANKLE].visibility = 0.1;
    pose[POSE_IDX.RIGHT_ANKLE].visibility = 0.1;
    expect(selectVisibleSquatSide(pose, 0.48)).toBeNull();
  });

  it('applies hysteresis to prevent mid-rep side flipping', () => {
    const pose = makeSyntheticPose({ visibility: 0.8 });
    pose[POSE_IDX.RIGHT_HIP].visibility = 0.84;
    // Right is only +0.01 avg higher than left (< 0.08 hysteresis), so keep 'left'
    const kept = selectBestSide(pose, 0.5, 'left', 0.08);
    expect(kept?.side).toBe('left');
  });
});
