import { describe, expect, it } from 'vitest';
import { generateTrainingPlan } from '../src/engine/trainingPlanner';

describe('generateTrainingPlan (TEST DATA)', () => {
  it('generates a 7-day plan prioritizing the lowest scoring category', () => {
    const plan = generateTrainingPlan({
      speed: 82,
      lowerBodyPower: 78,
      coreEndurance: 40,
      movementControl: 75,
    });
    expect(plan).toHaveLength(7);
    expect(plan[0].focus).toContain('Core Endurance');
    expect(plan[0].exercises.length).toBeGreaterThan(0);
  });
});
