import { AthleteProfile } from '../../types/athlete';

interface LeaderboardRowProps {
  rank: number;
  athlete: AthleteProfile;
  index: number;
  squatDelta: number;
  compact?: boolean;
}

export function LeaderboardRow({
  rank,
  athlete,
  index,
  squatDelta,
  compact = false,
}: LeaderboardRowProps) {
  const rankBadgeClass =
    rank === 1 ? 'badge-coral' : rank <= 3 ? 'badge-green' : 'badge-neutral';

  return (
    <tr>
      <td>
        <span className={`badge ${rankBadgeClass}`}>#{rank}</span>
      </td>
      <td>
        <span style={{ fontWeight: 600 }}>
          {athlete.isPublicPassport || athlete.isDemo
            ? athlete.displayName
            : `Private Athlete (${athlete.id})`}
        </span>{' '}
        {athlete.isDemo && <span className="badge badge-demo">DEMO DATA</span>}
      </td>
      {!compact && (
        <td>
          <span className="badge badge-neutral">{athlete.ageCategory}</span>
        </td>
      )}
      <td>{athlete.district}</td>
      {!compact && <td>{athlete.schoolOrCollege}</td>}
      <td>
        <strong style={{ color: 'var(--perf-green)', fontFamily: 'var(--font-mono)' }}>
          {index}
        </strong>
      </td>
      <td>
        <span style={{ color: squatDelta > 0 ? 'var(--perf-green)' : 'var(--text-secondary)', fontWeight: 600 }}>
          {squatDelta > 0 ? `+${squatDelta} reps` : `${squatDelta} reps`}
        </span>
      </td>
    </tr>
  );
}
