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
    // Feed each angle 3 times to let median + EMA settle cleanly
    for (let k = 0; k < 3; k++) {
      last = detector.step(makeSyntheticPose({ kneeAngleDeg: ang }), t, true);
      t += stepMs / 3;
    }
  }
  return { last, nextTimeMs: t };
}

describe('SquatDetector (TEST DATA)', () => {
  it('TEST 1: athlete stands still for 30 seconds -> valid = 0, invalid = 0', () => {
    const detector = new SquatDetector();
    let t = 0;
    let last = null;
    // 30 seconds at ~30 fps = 900 frames at standing angle ~173 deg
    for (let i = 0; i < 900; i++) {
      last = detector.step(makeSyntheticPose({ kneeAngleDeg: 173 }), t, true);
      t += 33.3;
    }
    expect(last?.state).toBe('READY');
    expect(last?.validReps).toBe(0);
    expect(last?.invalidReps).toBe(0);
  });

  it('TEST 2: athlete performs one complete squat -> valid = 1, invalid = 0', () => {
    const detector = new SquatDetector();
    const { last } = feedAngles(detector, [175, 140, 110, 85, 85, 115, 145, 172]);
    expect(last?.validReps).toBe(1);
    expect(last?.invalidReps).toBe(0);
  });

  it('TEST 3: athlete performs one shallow half squat and returns -> valid = 0, invalid = 1', () => {
    const detector = new SquatDetector();
    const { last } = feedAngles(detector, [175, 140, 120, 145, 172]);
    expect(last?.validReps).toBe(0);
    expect(last?.invalidReps).toBe(1);
  });

  it('TEST 4: athlete stands still with small noisy landmark movements + single-frame spike -> valid = 0, invalid = 0', () => {
    const detector = new SquatDetector(CALIBRATION_PRESETS.balanced);
    // Deterministic standing jitter (~165..179) plus isolated 1-frame MediaPipe teleport glitches
    let t = 0;
    let last = null;
    const offsets = [0, 3, -4, 2, -6, 1, -3, 4, -5, 2];
    for (let i = 0; i < 300; i++) {
      const angle = i === 120 || i === 240 ? 92 : 172 + offsets[i % offsets.length];
      last = detector.step(makeSyntheticPose({ kneeAngleDeg: angle }), t, true);
      t += 40;
    }
    expect(last?.validReps).toBe(0);
    expect(last?.invalidReps).toBe(0);
  });

  it('TEST 5: athlete loses camera tracking while standing -> no additional count', () => {
    const detector = new SquatDetector();
    const { nextTimeMs } = feedAngles(detector, [175, 175, 175]);
    const lostShort = detector.step(null, nextTimeMs + 100, false);
    expect(lostShort.validReps).toBe(0);
    expect(lostShort.invalidReps).toBe(0);
    expect(lostShort.feedbackKey).toBe('trackingLost');

    // Prolonged tracking loss safely resets back to WAITING_FOR_STANDING without counting
    const lostLong = detector.step(null, nextTimeMs + 2000, false);
    expect(lostLong.state).toBe('WAITING_FOR_STANDING');
    expect(lostLong.validReps).toBe(0);
    expect(lostLong.invalidReps).toBe(0);

    // Recovering standing does not count either
    const { last: recovered } = feedAngles(detector, [174, 174], nextTimeMs + 2100);
    expect(recovered?.validReps).toBe(0);
    expect(recovered?.invalidReps).toBe(0);
  });

  it('TEST 6: athlete performs five complete squats -> valid = 5, invalid = 0', () => {
    const detector = new SquatDetector();
    let t = 0;
    let last = null;
    const oneRep = [175, 140, 110, 85, 85, 115, 145, 172, 174, 174];
    for (let rep = 0; rep < 5; rep++) {
      const res = feedAngles(detector, oneRep, t, 120);
      last = res.last;
      t = res.nextTimeMs + 420; // pause briefly standing between reps
    }
    expect(last?.validReps).toBe(5);
    expect(last?.invalidReps).toBe(0);
  });

  it('TEST 7: athlete performs a half squat and then a complete squat -> valid = 1, invalid = 1', () => {
    const detector = new SquatDetector();
    const first = feedAngles(detector, [175, 140, 120, 145, 172], 0, 120);
    expect(first.last?.validReps).toBe(0);
    expect(first.last?.invalidReps).toBe(1);

    const second = feedAngles(
      detector,
      [174, 140, 110, 85, 85, 115, 145, 172],
      first.nextTimeMs + 450,
      120
    );
    expect(second.last?.validReps).toBe(1);
    expect(second.last?.invalidReps).toBe(1);
  });

  it('TEST 8: athlete holds a partial squat without returning to standing -> no completed valid or invalid rep yet', () => {
    const detector = new SquatDetector();
    const start = feedAngles(detector, [175, 140, 120], 0, 120);
    let t = start.nextTimeMs;
    let held = start.last;
    // Hold 120 deg partial squat for 3 seconds
    for (let i = 0; i < 60; i++) {
      held = detector.step(makeSyntheticPose({ kneeAngleDeg: 120 }), t, true);
      t += 50;
    }
    expect(held?.state).toBe('DESCENDING');
    expect(held?.validReps).toBe(0);
    expect(held?.invalidReps).toBe(0);
  });

  it('ignores tiny standing micro-bends without firing false invalid reps', () => {
    const detector = new SquatDetector(CALIBRATION_PRESETS.balanced);
    const { last } = feedAngles(detector, [172, 145, 144, 170]);
    expect(last?.validReps).toBe(0);
    expect(last?.invalidReps).toBe(0);
  });

  it('respects strict vs accessible calibration presets', () => {
    const strict = new SquatDetector(CALIBRATION_PRESETS.strict);
    const accessible = new SquatDetector(CALIBRATION_PRESETS.accessible);

    const squatAt104 = [175, 140, 104, 104, 140, 172, 174];
    const strictRes = feedAngles(strict, squatAt104).last;
    expect(strictRes?.validReps).toBe(0);
    expect(strictRes?.invalidReps).toBe(1);

    const accessibleRes = feedAngles(accessible, squatAt104).last;
    expect(accessibleRes?.validReps).toBe(1);
    expect(accessibleRes?.invalidReps).toBe(0);
  });

  it('rejects incomplete return when athlete drops back down without standing', () => {
    const detector = new SquatDetector();
    const { last } = feedAngles(detector, [175, 140, 85, 85, 120, 85]);
    expect(last?.validReps).toBe(0);
    expect(last?.invalidReps).toBe(1);
  });

  it('counts a diagonal laptop-webcam full squat around 106 deg with rebound and 0.40 ankle visibility', () => {
    const detector = new SquatDetector(CALIBRATION_PRESETS.balanced);
    const angles = [166, 165, 164, 145, 124, 108, 106, 122, 144, 158, 162];
    let t = 0;
    let last = null;
    for (const ang of angles) {
      for (let k = 0; k < 2; k++) {
        // Simulate ankle visibility dipping slightly to 0.40 at bottom flexion
        const vis = ang <= 115 ? 0.4 : 0.85;
        last = detector.step(makeSyntheticPose({ kneeAngleDeg: ang, visibility: vis }), t, true);
        t += 40;
      }
    }
    expect(last?.validReps).toBe(1);
    expect(last?.invalidReps).toBe(0);
  });
});
