import { describe, expect, it } from 'vitest';
import { analyzeSprintVideo } from '../src/engine/sprintAnalyzer';
import { makeSyntheticPose } from './fixtures/syntheticLandmarks';

describe('analyzeSprintVideo (TEST DATA)', () => {
  it('computes elapsed time and speed from hip midpoint line crossings', () => {
    // Hip moves linearly from x=0.1 at t=0s to x=0.9 at t=4.0s (0.2/sec)
    // StartX = 0.2 (crosses at t=0.5s), FinishX = 0.8 (crosses at t=3.5s) => elapsed = 3.0s
    // Distance = 18m => avgSpeed = 6.0 m/s
    const samples = Array.from({ length: 21 }, (_, i) => {
      const t = i * 0.2;
      const hipX = 0.1 + 0.2 * t;
      return {
        timeSec: t,
        landmarks: makeSyntheticPose({ hipX }),
      };
    });

    const res = analyzeSprintVideo(samples, 18, 0.2, 0.8);
    expect(res.reliable).toBe(true);
    expect(res.elapsedSec).toBeCloseTo(3.0, 1);
    expect(res.avgSpeedMps).toBeCloseTo(6.0, 1);
  });

  it('rejects unreliable videos with missing pose tracking', () => {
    const samples = Array.from({ length: 10 }, (_, i) => ({
      timeSec: i * 0.2,
      landmarks: null,
    }));
    const res = analyzeSprintVideo(samples, 20, 0.2, 0.8);
    expect(res.reliable).toBe(false);
    expect(res.rejectionReason).toBeTruthy();
  });
});
