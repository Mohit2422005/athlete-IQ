import { CheckCircle2, XCircle } from 'lucide-react';

interface RepCountersProps {
  validReps: number;
  invalidReps: number;
}

export function RepCounters({ validReps, invalidReps }: RepCountersProps) {
  return (
    <div className="grid-2">
      <div
        className="metric-tile white"
        style={{ borderColor: 'rgba(33, 134, 91, 0.35)' }}
      >
        <span className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--perf-green)' }}>
          <CheckCircle2 size={14} /> Valid Reps
        </span>
        <span className="metric-value green">{validReps}</span>
      </div>

      <div
        className="metric-tile white"
        style={{ borderColor: 'rgba(216, 61, 61, 0.35)' }}
      >
        <span className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--error-red)' }}>
          <XCircle size={14} /> Invalid Reps
        </span>
        <span className="metric-value red">{invalidReps}</span>
      </div>
    </div>
  );
}
