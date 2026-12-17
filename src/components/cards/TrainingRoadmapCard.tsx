import { TrainingDayPlan } from '../../types/coaching';

interface TrainingRoadmapCardProps {
  dayPlan: TrainingDayPlan;
}

export function TrainingRoadmapCard({ dayPlan }: TrainingRoadmapCardProps) {
  return (
    <div className="metric-tile white" style={{ gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <strong style={{ fontSize: '1rem' }}>Day {dayPlan.day}</strong>
        <span className="badge badge-coral">{dayPlan.focus}</span>
      </div>
      <ul style={{ margin: '2px 0', paddingLeft: 18, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
        {dayPlan.exercises.map((ex, idx) => (
          <li key={idx}>
            <strong>{ex.name}</strong> — {ex.sets} × {ex.repsOrDuration} (rest {ex.restSec}s)
          </li>
        ))}
      </ul>
      <span className="muted" style={{ fontSize: '0.78rem' }}>
        {dayPlan.notes}
      </span>
    </div>
  );
}
