import { describe, expect, it } from 'vitest';
import { evaluateCameraQuality } from '../src/engine/cameraQuality';
import { computeAssessmentReliability } from '../src/engine/reliability';
import { makeSyntheticPose } from './fixtures/syntheticLandmarks';

describe('evaluateCameraQuality & computeAssessmentReliability (TEST DATA)', () => {
  it('passes clean full-body single-person framing', () => {
    const report = evaluateCameraQuality([makeSyntheticPose({ visibility: 0.9 })]);
    expect(report.isAcceptable).toBe(true);
    expect(report.guidanceKey).toBe('ok');
  });

  it('flags no_person when pose array is empty', () => {
    const report = evaluateCameraQuality([]);
    expect(report.isAcceptable).toBe(false);
    expect(report.guidanceKey).toBe('no_person');
  });

  it('flags multiple_people when more than one person is in frame', () => {
    const report = evaluateCameraQuality([makeSyntheticPose(), makeSyntheticPose()]);
    expect(report.isAcceptable).toBe(false);
    expect(report.multiplePeople).toBe(true);
    expect(report.guidanceKey).toBe('multiple_people');
  });

  it('flags low_visibility when landmark visibility is below threshold', () => {
    const report = evaluateCameraQuality([makeSyntheticPose({ visibility: 0.25 })]);
    expect(report.isAcceptable).toBe(false);
    expect(report.guidanceKey).toBe('low_visibility');
  });

  it('computes a separate heuristic reliability tier and penalizes discontinuities', () => {
    const high = computeAssessmentReliability({
      totalFrames: 100,
      trackedFrames: 98,
      framingPassFrames: 95,
      visibilitySum: 90,
      multiPersonFrames: 0,
      discontinuityFrames: 0,
    });
    expect(high.tier).toBe('HIGH');
    expect(high.notes[0]).toContain('not a calibrated accuracy probability');

    const low = computeAssessmentReliability({
      totalFrames: 100,
      trackedFrames: 40,
      framingPassFrames: 30,
      visibilitySum: 20,
      multiPersonFrames: 5,
      discontinuityFrames: 4,
    });
    expect(low.tier).toBe('LOW');
    expect(low.index).toBeLessThan(55);
  });
});
