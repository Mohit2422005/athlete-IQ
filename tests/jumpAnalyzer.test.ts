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

  it('recovers valid jump arc even if video starts mid-motion or has a 1-frame early jitter blip', () => {
    const samples = [
      // Clip starts mid-motion (ankle drops to floor), then 1-frame 33ms jitter blip, then real 400ms jump
      { timeSec: 0.0, landmarks: makeSyntheticPose({ ankleY: 0.79 }) },
      { timeSec: 0.04, landmarks: makeSyntheticPose({ ankleY: 0.85 }) },
      { timeSec: 0.08, landmarks: makeSyntheticPose({ ankleY: 0.88 }) },
      { timeSec: 0.12, landmarks: makeSyntheticPose({ ankleY: 0.88 }) },
      { timeSec: 0.16, landmarks: makeSyntheticPose({ ankleY: 0.88 }) },
      // Tiny 40ms noise blip (< 140ms minFlightMs) that must not abort real jump detection
      { timeSec: 0.20, landmarks: makeSyntheticPose({ ankleY: 0.84 }) },
      { timeSec: 0.24, landmarks: makeSyntheticPose({ ankleY: 0.88 }) },
      // Real jump from t=0.40s to t=0.80s (T = 0.40s -> h ~ 19.6 cm)
      ...Array.from({ length: 8 }, (_, i) => ({
        timeSec: 0.4 + i * 0.05,
        landmarks: makeSyntheticPose({ ankleY: 0.77 }),
      })),
      { timeSec: 0.80, landmarks: makeSyntheticPose({ ankleY: 0.88 }) },
      { timeSec: 0.84, landmarks: makeSyntheticPose({ ankleY: 0.88 }) },
    ];
    const res = analyzeVerticalJump(samples);
    expect(res.reliable).toBe(true);
    expect(res.flightTimeMs).toBe(400);
    expect(res.jumpHeightCm).toBeCloseTo(19.6, 1);
  });
});
