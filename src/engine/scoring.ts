import {
  BENCHMARK_DISCLAIMER,
  CATEGORY_WEIGHTS,
  PROVISIONAL_BENCHMARKS,
} from '../config/benchmarks';
import {
  AgeCategory,
  AssessmentRecord,
  CategoryScores,
} from '../types/athlete';

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Computes deterministic, age-category-aware normalised scores from raw measurements.
 * Never compares athletes across incompatible age groups.
 */
export function computeCategoryScores(
  ageCategory: AgeCategory,
  assessments: AssessmentRecord[]
): CategoryScores {
  const bench = PROVISIONAL_BENCHMARKS[ageCategory];

  const bestByType = (type: AssessmentRecord['testType']): AssessmentRecord | undefined => {
    const matching = assessments.filter((a) => a.testType === type);
    if (matching.length === 0) return undefined;
    // Pick the most recent reliable record, or most recent overall
    return [...matching].sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];
  };

  const squat = bestByType('squat');
  const situp = bestByType('situp');
  const jump = bestByType('jump');
  const sprint = bestByType('sprint');

  const speed =
    sprint?.rawMetrics.avgSpeedMps !== undefined
      ? clampScore((sprint.rawMetrics.avgSpeedMps / bench.sprintMpsTarget) * 85)
      : null;

  const lowerBodyPower =
    jump?.rawMetrics.jumpHeightCm !== undefined
      ? clampScore((jump.rawMetrics.jumpHeightCm / bench.jumpCmTarget) * 85)
      : null;

  const coreEndurance =
    situp?.rawMetrics.validReps !== undefined
      ? clampScore((situp.rawMetrics.validReps / bench.situpValidTarget) * 85)
      : null;

  let movementControl: number | null = null;
  if (squat?.rawMetrics.validReps !== undefined) {
    const valid = squat.rawMetrics.validReps;
    const invalid = squat.rawMetrics.invalidReps ?? 0;
    const total = valid + invalid;
    const formRatio = total > 0 ? valid / total : 0;
    const volumeScore = (valid / bench.squatValidTarget) * 65;
    const formScore = formRatio * 35;
    movementControl = clampScore(volumeScore + formScore);
  }

  return {
    speed,
    lowerBodyPower,
    coreEndurance,
    movementControl,
  };
}

export function computeOverallFitnessIndex(categories: CategoryScores): number | null {
  const entries: { score: number | null; weight: number }[] = [
    { score: categories.speed, weight: CATEGORY_WEIGHTS.speed },
    { score: categories.lowerBodyPower, weight: CATEGORY_WEIGHTS.lowerBodyPower },
    { score: categories.coreEndurance, weight: CATEGORY_WEIGHTS.coreEndurance },
    { score: categories.movementControl, weight: CATEGORY_WEIGHTS.movementControl },
  ];

  const available = entries.filter((e) => e.score !== null) as {
    score: number;
    weight: number;
  }[];

  if (available.length === 0) return null;

  const weightSum = available.reduce((acc, e) => acc + e.weight, 0);
  const weightedTotal = available.reduce((acc, e) => acc + e.score * e.weight, 0);
  return clampScore(weightedTotal / weightSum);
}

export { BENCHMARK_DISCLAIMER };
