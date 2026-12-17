import { describe, expect, it } from 'vitest';
import { computeCategoryScores, computeOverallFitnessIndex } from '../src/engine/scoring';
import { AssessmentRecord } from '../src/types/athlete';

const TEST_ASSESSMENTS: AssessmentRecord[] = [
  {
    id: 'T1',
    athleteId: 'TEST-ATH',
    testType: 'squat',
    timestamp: '2026-12-17T10:00:00.000Z',
    inputMode: 'live_webcam',
    language: 'en',
    rawMetrics: { validReps: 20, invalidReps: 0 },
    reliability: {
      index: 90,
      tier: 'HIGH',
      avgVisibility: 0.9,
      trackingContinuityPct: 95,
      framingPassPct: 95,
      notes: [],
    },
    integrity: { multiPersonFrames: 0, discontinuityFrames: 0, status: 'VERIFIED_SESSION' },
  },
];

describe('scoring (TEST DATA)', () => {
  it('returns deterministic age-category-aware scores', () => {
    const u14 = computeCategoryScores('U14', TEST_ASSESSMENTS);
    const u19 = computeCategoryScores('U19', TEST_ASSESSMENTS);
    expect(u14.movementControl).toBeGreaterThan(u19.movementControl ?? 0);
    expect(u14.speed).toBeNull();
    expect(computeOverallFitnessIndex(u14)).toBe(u14.movementControl);
  });
});
