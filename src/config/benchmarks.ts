import { AgeCategory } from '../types/athlete';

export interface ProvisionalBenchmark {
  squatValidTarget: number;
  situpValidTarget: number;
  jumpCmTarget: number;
  sprintMpsTarget: number;
}

/**
 * Provisional age-category prototype benchmarks.
 * Athletes are only compared and normalised within their own age category.
 */
export const PROVISIONAL_BENCHMARKS: Record<AgeCategory, ProvisionalBenchmark> = {
  U14: {
    squatValidTarget: 15,
    situpValidTarget: 18,
    jumpCmTarget: 32,
    sprintMpsTarget: 5.8,
  },
  U16: {
    squatValidTarget: 20,
    situpValidTarget: 24,
    jumpCmTarget: 38,
    sprintMpsTarget: 6.4,
  },
  U19: {
    squatValidTarget: 25,
    situpValidTarget: 30,
    jumpCmTarget: 45,
    sprintMpsTarget: 7.0,
  },
  OPEN: {
    squatValidTarget: 28,
    situpValidTarget: 32,
    jumpCmTarget: 48,
    sprintMpsTarget: 7.2,
  },
};

export const CATEGORY_WEIGHTS = {
  speed: 0.28,
  lowerBodyPower: 0.27,
  coreEndurance: 0.22,
  movementControl: 0.23,
} as const;

export const BENCHMARK_DISCLAIMER =
  'Provisional prototype benchmarks & weights (not scientifically validated talent selection).';
