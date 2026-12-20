import { Crown, Medal, TrendingUp, Trophy } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { AthleteProfile } from '../../types/athlete';

interface LeaderboardRowProps {
  rank: number;
  athlete: AthleteProfile;
  index: number;
  squatDelta: number;
  compact?: boolean;
  rowIndex?: number;
}

export function LeaderboardRow({
  rank,
  athlete,
  index,
  squatDelta,
  compact = false,
  rowIndex = 0,
}: LeaderboardRowProps) {
  const reduced = useReducedMotion();
  const rankBadgeClass =
    rank === 1 ? 'badge-coral' : rank <= 3 ? 'badge-green' : 'badge-neutral';

  const displayIdentity =
    athlete.isPublicPassport || athlete.isDemo
      ? athlete.displayName
      : `Private Athlete (${athlete.id})`;

  return (
    <motion.tr
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduced ? 0 : 0.24,
        delay: reduced ? 0 : Math.min(0.35, rowIndex * 0.04),
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <td>
        <span className={`badge ${rankBadgeClass}`}>
          {rank === 1 && <Crown size={12} />}
          {rank === 2 && <Trophy size={12} />}
          {rank === 3 && <Medal size={12} />}
          #{rank}
        </span>
      </td>
      <td>
        <span style={{ fontWeight: 600 }}>{displayIdentity}</span>{' '}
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
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            color: squatDelta > 0 ? 'var(--perf-green)' : 'var(--text-secondary)',
            fontWeight: 600,
          }}
        >
          {squatDelta > 0 && <TrendingUp size={13} />}
          {squatDelta > 0 ? `+${squatDelta} reps` : `${squatDelta} reps`}
        </span>
      </td>
    </motion.tr>
  );
}
