import { CategoryScores } from '../types/athlete';
import { SportRecommendation } from '../types/coaching';

const DISCLAIMER =
  'Explainable rule-based suggestion from current prototype tests. Does not predict future champion status or serve as definitive talent selection.';

/**
 * Rule-based sport recommendation engine with explicit, human-readable explanations.
 */
export function recommendSports(scores: CategoryScores): SportRecommendation[] {
  const speed = scores.speed ?? 0;
  const power = scores.lowerBodyPower ?? 0;
  const core = scores.coreEndurance ?? 0;
  const control = scores.movementControl ?? 0;

  const hasAny =
    scores.speed !== null ||
    scores.lowerBodyPower !== null ||
    scores.coreEndurance !== null ||
    scores.movementControl !== null;

  if (!hasAny) {
    return [];
  }

  const candidates: SportRecommendation[] = [];

  // 1. Track Sprints & Hurdles
  {
    const matchScore = Math.round(speed * 0.55 + power * 0.35 + control * 0.1);
    const reasons: string[] = [];
    if (scores.speed !== null) reasons.push(`Speed score (${speed}/100) supports short-burst acceleration.`);
    if (scores.lowerBodyPower !== null) reasons.push(`Lower-body power (${power}/100) aids drive phase.`);
    if (reasons.length === 0) reasons.push('Complete Sprint and Jump tests to refine this match.');
    candidates.push({
      sport: 'Athletics — Short Sprints (100m / 200m)',
      matchScore,
      reasons,
      disclaimer: DISCLAIMER,
    });
  }

  // 2. Kabaddi / Kho-Kho (Grassroots agility + power + core)
  {
    const matchScore = Math.round(speed * 0.3 + power * 0.25 + core * 0.25 + control * 0.2);
    const reasons: string[] = [];
    if (scores.coreEndurance !== null) reasons.push(`Core endurance (${core}/100) supports torso stability in raids/tags.`);
    if (scores.movementControl !== null) reasons.push(`Movement control (${control}/100) supports low-stance changes of direction.`);
    if (scores.speed !== null) reasons.push(`Sprint speed (${speed}/100) aids pursuit and escape.`);
    candidates.push({
      sport: 'Kabaddi / Kho-Kho',
      matchScore,
      reasons,
      disclaimer: DISCLAIMER,
    });
  }

  // 3. Long Jump / Volleyball
  {
    const matchScore = Math.round(power * 0.55 + speed * 0.3 + core * 0.15);
    const reasons: string[] = [];
    if (scores.lowerBodyPower !== null) reasons.push(`Vertical power (${power}/100) directly supports take-off impulse.`);
    if (scores.speed !== null) reasons.push(`Approach speed (${speed}/100) converts into horizontal/vertical lift.`);
    if (reasons.length === 0) reasons.push('Complete Vertical Jump test to measure explosive leg power.');
    candidates.push({
      sport: 'Volleyball / Long Jump',
      matchScore,
      reasons,
      disclaimer: DISCLAIMER,
    });
  }

  // 4. Football / Hockey
  {
    const matchScore = Math.round(speed * 0.35 + core * 0.25 + control * 0.25 + power * 0.15);
    const reasons: string[] = [];
    if (scores.movementControl !== null) reasons.push(`Squat form & control (${control}/100) supports deceleration and balance.`);
    if (scores.coreEndurance !== null) reasons.push(`Core endurance (${core}/100) supports repeated sprints and shielding.`);
    if (scores.speed !== null) reasons.push(`Measured speed (${speed}/100) fits field-sport transitions.`);
    candidates.push({
      sport: 'Football / Field Hockey',
      matchScore,
      reasons,
      disclaimer: DISCLAIMER,
    });
  }

  return candidates.sort((a, b) => b.matchScore - a.matchScore).slice(0, 3);
}
