import { describe, expect, it } from 'vitest';
import { SitupDetector } from '../src/engine/situpDetector';
import { makeSyntheticPose } from './fixtures/syntheticLandmarks';

function feedHipAngles(detector: SitupDetector, angles: number[], startMs = 0) {
  let t = startMs;
  let last = null;
  for (const ang of angles) {
    for (let k = 0; k < 4; k++) {
      last = detector.step(makeSyntheticPose({ hipAngleDeg: ang }), t, true);
      t += 40;
    }
  }
  return last;
}

describe('SitupDetector (TEST DATA)', () => {
  it('counts a complete sit-up sequence', () => {
    const detector = new SitupDetector();
    const last = feedHipAngles(detector, [145, 105, 80, 58, 58, 88, 132]);
    expect(last?.validReps).toBe(1);
    expect(last?.invalidReps).toBe(0);
  });

  it('rejects a partial sit-up that fails to reach top angle', () => {
    const detector = new SitupDetector();
    const last = feedHipAngles(detector, [145, 105, 92, 110, 135]);
    expect(last?.validReps).toBe(0);
    expect(last?.invalidReps).toBe(1);
  });
});
