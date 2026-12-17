import { describe, expect, it } from 'vitest';
import { analyzeVerticalJump } from '../src/engine/jumpAnalyzer';
import { makeSyntheticPose } from './fixtures/syntheticLandmarks';

describe('analyzeVerticalJump (TEST DATA)', () => {
  it('computes jump height from flight time h = gT^2/8 with warning', () => {
    const samples = [
      ...Array.from({ length: 6 }, (_, i) => ({
        timeSec: i * 0.05,
        landmarks: makeSyntheticPose({ ankleY: 0.88 }),
      })),
      // Airborne from t = 0.30s to t = 0.80s (T = 0.50s => h ~ 30.7 cm)
      ...Array.from({ length: 10 }, (_, i) => ({
        timeSec: 0.3 + i * 0.05,
        landmarks: makeSyntheticPose({ ankleY: 0.78 }),
      })),
      {
        timeSec: 0.8,
        landmarks: makeSyntheticPose({ ankleY: 0.88 }),
      },
    ];

    const res = analyzeVerticalJump(samples);
    expect(res.reliable).toBe(true);
    expect(res.flightTimeMs).toBe(500);
    expect(res.jumpHeightCm).toBeCloseTo(30.7, 1);
    expect(res.warning).toContain('h = gT²/8');
  });

  it('marks unreliable when landing is never detected', () => {
    const samples = Array.from({ length: 8 }, (_, i) => ({
      timeSec: i * 0.05,
      landmarks: makeSyntheticPose({ ankleY: i < 5 ? 0.88 : 0.75 }),
    }));
    const res = analyzeVerticalJump(samples);
    expect(res.reliable).toBe(false);
    expect(res.confidenceLabel).toBe('UNRELIABLE');
  });
});
