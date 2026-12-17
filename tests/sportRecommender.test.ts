import { describe, expect, it } from 'vitest';
import { recommendSports } from '../src/engine/sportRecommender';

describe('sportRecommender (TEST DATA)', () => {
  it('returns explainable sport recommendations with reasons', () => {
    const recs = recommendSports({
      speed: 88,
      lowerBodyPower: 84,
      coreEndurance: 70,
      movementControl: 76,
    });
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].reasons.length).toBeGreaterThan(0);
    expect(recs[0].disclaimer).toContain('Does not predict future champion status');
  });
});
