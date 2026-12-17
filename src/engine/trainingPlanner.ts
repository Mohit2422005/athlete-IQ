import { CategoryScores } from '../types/athlete';
import { TrainingDayPlan } from '../types/coaching';

/**
 * Generates a transparent, rule-based 7-day beginner training plan
 * targeting the athlete's lowest-scoring fitness categories.
 */
export function generateTrainingPlan(scores: CategoryScores): TrainingDayPlan[] {
  const items: { key: keyof CategoryScores; label: string; score: number }[] = [
    { key: 'movementControl', label: 'Movement Control', score: scores.movementControl ?? 50 },
    { key: 'coreEndurance', label: 'Core Endurance', score: scores.coreEndurance ?? 50 },
    { key: 'lowerBodyPower', label: 'Lower-Body Power', score: scores.lowerBodyPower ?? 50 },
    { key: 'speed', label: 'Speed & Acceleration', score: scores.speed ?? 50 },
  ];
  const ranked = items.sort((a, b) => a.score - b.score);

  const primaryFocus = ranked[0];
  const secondaryFocus = ranked[1];

  return [
    {
      day: 1,
      focus: `Priority Focus: ${primaryFocus.label}`,
      exercises: [
        { name: 'Bodyweight Tempo Squats (3s down)', sets: 3, repsOrDuration: '10 reps', restSec: 60 },
        { name: 'Glute Bridges', sets: 3, repsOrDuration: '12 reps', restSec: 45 },
        { name: 'Forearm Plank', sets: 3, repsOrDuration: '25 sec', restSec: 45 },
      ],
      notes: `Targets your current lowest category (${primaryFocus.label}: ${primaryFocus.score}/100).`,
    },
    {
      day: 2,
      focus: `Secondary Focus: ${secondaryFocus.label}`,
      exercises: [
        { name: 'Controlled Sit-ups (full range)', sets: 3, repsOrDuration: '12 reps', restSec: 60 },
        { name: 'Standing Calf Raises', sets: 3, repsOrDuration: '15 reps', restSec: 45 },
        { name: 'High-Knee March in Place', sets: 3, repsOrDuration: '30 sec', restSec: 45 },
      ],
      notes: 'Focus on clean, controlled form rather than speed.',
    },
    {
      day: 3,
      focus: 'Active Recovery & Mobility',
      exercises: [
        { name: 'Hip & Ankle Mobility Circles', sets: 2, repsOrDuration: '60 sec', restSec: 30 },
        { name: 'Brisk Walk / Light Jog', sets: 1, repsOrDuration: '15 min', restSec: 0 },
      ],
      notes: 'Light movement to aid recovery without joint strain.',
    },
    {
      day: 4,
      focus: 'Lower-Body Power & Jump Mechanics',
      exercises: [
        { name: 'Snap-Downs to Athletic Stance', sets: 3, repsOrDuration: '8 reps', restSec: 60 },
        { name: 'Vertical Pogo Hops', sets: 3, repsOrDuration: '12 hops', restSec: 60 },
        { name: 'Reverse Lunges (alternating)', sets: 3, repsOrDuration: '10 each leg', restSec: 60 },
      ],
      notes: 'Land softly with knees aligned over toes.',
    },
    {
      day: 5,
      focus: 'Speed & Acceleration Mechanics',
      exercises: [
        { name: 'A-Skip Drills (20m)', sets: 4, repsOrDuration: '20 m', restSec: 60 },
        { name: '20m Acceleration Starts', sets: 4, repsOrDuration: '20 m', restSec: 90 },
        { name: 'Dead Bug Core Hold', sets: 3, repsOrDuration: '10 each side', restSec: 45 },
      ],
      notes: 'Take full rest between sprint efforts.',
    },
    {
      day: 6,
      focus: `Combined Circuit (${primaryFocus.label} + Core)`,
      exercises: [
        { name: 'Full-Depth Squats', sets: 3, repsOrDuration: '12 reps', restSec: 60 },
        { name: 'Full-Range Sit-ups', sets: 3, repsOrDuration: '12 reps', restSec: 60 },
        { name: 'Broad Jump (stick landing)', sets: 3, repsOrDuration: '6 reps', restSec: 75 },
      ],
      notes: 'Stop any set if form breaks down.',
    },
    {
      day: 7,
      focus: 'Rest & Optional Re-Assessment',
      exercises: [
        { name: 'Gentle Stretching', sets: 1, repsOrDuration: '10 min', restSec: 0 },
      ],
      notes: 'Rest well; optionally re-run an Athlete IQ assessment to track progress.',
    },
  ];
}
