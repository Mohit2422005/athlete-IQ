import { TrainingRoadmapCard } from '../components/cards/TrainingRoadmapCard';
import { StateBanner } from '../components/common/StateBanner';
import { computeCategoryScores } from '../engine/scoring';
import { generateTrainingPlan } from '../engine/trainingPlanner';
import { AssessmentRecord, AthleteProfile } from '../types/athlete';

interface TrainingRoadmapPageProps {
  activeAthlete: AthleteProfile | null;
  assessments: AssessmentRecord[];
}

export function TrainingRoadmapPage({ activeAthlete, assessments }: TrainingRoadmapPageProps) {
  if (!activeAthlete) {
    return (
      <StateBanner
        variant="empty"
        title="No active athlete selected"
        message="Select or register an athlete to view their 7-day training plan."
      />
    );
  }

  const athleteRecords = assessments.filter((a) => a.athleteId === activeAthlete.id);
  const scores = computeCategoryScores(activeAthlete.ageCategory, athleteRecords);
  const plan = generateTrainingPlan(scores);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 className="editorial-h1">7-Day Personal Training Roadmap</h1>
        <p className="editorial-subtitle">
          Rule-based beginner schedule for {activeAthlete.displayName}, prioritizing weaker fitness categories.
        </p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Weekly Schedule</h2>
          <span className="badge badge-green">Transparent Rule Engine</span>
        </div>

        <div className="grid-2">
          {plan.map((day) => (
            <TrainingRoadmapCard key={day.day} dayPlan={day} />
          ))}
        </div>
      </div>
    </div>
  );
}
