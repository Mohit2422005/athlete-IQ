import { describe, expect, it } from 'vitest';
import { CALIBRATION_PRESETS } from '../src/config/calibration';
import { SquatDetector } from '../src/engine/squatDetector';
import { makeSyntheticPose } from './fixtures/syntheticLandmarks';

function feedAngles(
  detector: SquatDetector,
  angles: number[],
  startMs = 0,
  stepMs = 120
) {
  let t = startMs;
  let last = null;
  for (const ang of angles) {
    // Feed each angle 3 times to let EMA settle cleanly
    for (let k = 0; k < 3; k++) {
      last = detector.step(makeSyntheticPose({ kneeAngleDeg: ang }), t, true);
      t += stepMs / 3;
    }
  }
  return { last, nextTimeMs: t };
}

describe('SquatDetector (TEST DATA)', () => {
  it('counts one valid full squat exactly once', () => {
    const detector = new SquatDetector();
    const { last } = feedAngles(detector, [175, 140, 110, 85, 85, 115, 145, 172]);
    expect(last?.validReps).toBe(1);
    expect(last?.invalidReps).toBe(0);
  });

  it('rejects a half squat as invalid and does not increment validReps', () => {
    const detector = new SquatDetector();
    const { last } = feedAngles(detector, [175, 140, 120, 145, 172]);
    expect(last?.validReps).toBe(0);
    expect(last?.invalidReps).toBe(1);
  });

  it('ignores tiny standing micro-bends without firing false invalid reps', () => {
    const detector = new SquatDetector(CALIBRATION_PRESETS.balanced);
    // Brief weight shift to 144 deg (> 138 deg halfSquatTriggerMaxAngleDeg) and back to 170 deg
    const { last } = feedAngles(detector, [172, 145, 144, 170]);
    expect(last?.validReps).toBe(0);
    expect(last?.invalidReps).toBe(0);
  });

  it('respects strict vs accessible calibration presets', () => {
    const strict = new SquatDetector(CALIBRATION_PRESETS.strict);
    const accessible = new SquatDetector(CALIBRATION_PRESETS.accessible);

    const squatAt104 = [175, 140, 104, 104, 140, 172];
    expect(feedAngles(strict, squatAt104).last?.validReps).toBe(0);
    expect(feedAngles(strict, squatAt104).last?.invalidReps).toBe(1);

    expect(feedAngles(accessible, squatAt104).last?.validReps).toBe(1);
    expect(feedAngles(accessible, squatAt104).last?.invalidReps).toBe(0);
  });

  it('rejects incomplete return when athlete drops back down without standing', () => {
    const detector = new SquatDetector();
    const { last } = feedAngles(detector, [175, 140, 85, 85, 120, 85]);
    expect(last?.validReps).toBe(0);
    expect(last?.invalidReps).toBe(1);
  });

  it('does not create false repetitions during tracking loss', () => {
    const detector = new SquatDetector();
    const { nextTimeMs } = feedAngles(detector, [175, 140, 85]);
    const lost = detector.step(null, nextTimeMs + 100, false);
    expect(lost.validReps).toBe(0);
    expect(lost.invalidReps).toBe(0);
    expect(lost.feedbackKey).toBe('trackingLost');
  });
});
