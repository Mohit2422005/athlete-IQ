import { AgeCategory, CategoryScores } from './athlete';

export interface SportRecommendation {
  sport: string;
  matchScore: number;
  reasons: string[];
  disclaimer: string;
}

export interface TrainingDayPlan {
  day: number;
  focus: string;
  exercises: {
    name: string;
    sets: number;
    repsOrDuration: string;
    restSec: number;
  }[];
  notes: string;
}

export interface AthleteScorecard {
  athleteId: string;
  ageCategory: AgeCategory;
  categories: CategoryScores;
  overallFitnessIndex: number | null;
  provisionalLabel: string;
  recommendations: SportRecommendation[];
  trainingPlan: TrainingDayPlan[];
}
