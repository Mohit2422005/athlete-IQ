import { ProgressChart } from '../components/charts/ProgressChart';
import { StateBanner } from '../components/common/StateBanner';
import { AssessmentRecord, AthleteProfile } from '../types/athlete';

interface ProgressPageProps {
  activeAthlete: AthleteProfile | null;
  assessments: AssessmentRecord[];
}

export function ProgressPage({ activeAthlete, assessments }: ProgressPageProps) {
  if (!activeAthlete) {
    return (
      <StateBanner
        variant="empty"
        title="No active athlete selected"
        message="Select or register an athlete to view progress tracking."
      />
    );
  }

  const history = assessments
    .filter((a) => a.athleteId === activeAthlete.id)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  const squatPoints = history
    .filter((r) => r.testType === 'squat' && r.rawMetrics.validReps !== undefined)
    .map((r) => ({
      label: new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      value: r.rawMetrics.validReps ?? 0,
    }));

  const situpPoints = history
    .filter((r) => r.testType === 'situp' && r.rawMetrics.validReps !== undefined)
    .map((r) => ({
      label: new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      value: r.rawMetrics.validReps ?? 0,
    }));

  const jumpPoints = history
    .filter((r) => r.testType === 'jump' && r.rawMetrics.jumpHeightCm !== undefined)
    .map((r) => ({
      label: new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      value: r.rawMetrics.jumpHeightCm ?? 0,
    }));

  const sprintPoints = history
    .filter((r) => r.testType === 'sprint' && r.rawMetrics.avgSpeedMps !== undefined)
    .map((r) => ({
      label: new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      value: r.rawMetrics.avgSpeedMps ?? 0,
    }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 className="editorial-h1">Progress Tracking — {activeAthlete.displayName}</h1>
        <p className="editorial-subtitle">
          Historical comparisons and personal records across saved assessments.
        </p>
      </div>

      <div className="grid-2">
        <ProgressChart title="Valid Squats Over Time" unit="reps" points={squatPoints} color="#21865B" />
        <ProgressChart title="Valid Sit-ups Over Time" unit="reps" points={situpPoints} color="#A96712" />
        <ProgressChart title="Vertical Jump Height" unit="cm" points={jumpPoints} color="#21865B" />
        <ProgressChart title="Short Sprint Speed" unit="m/s" points={sprintPoints} color="#F15A36" />
      </div>
    </div>
  );
}
