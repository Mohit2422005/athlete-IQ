import { Eye, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { AthleteProfile, CategoryScores } from '../../types/athlete';

interface CoachShortlistCardProps {
  athlete: AthleteProfile;
  categories: CategoryScores;
  index: number;
  shortlisted: boolean;
  isInspected?: boolean;
  onToggleShortlist: (athleteId: string) => void;
  onInspect?: (athleteId: string) => void;
}

export function CoachShortlistCard({
  athlete,
  categories,
  index,
  shortlisted,
  isInspected = false,
  onToggleShortlist,
  onInspect,
}: CoachShortlistCardProps) {
  const reduced = useReducedMotion();

  return (
    <motion.tr
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.22 }}
    >
      <td>
        <strong>{athlete.displayName}</strong>{' '}
        {athlete.isDemo && <span className="badge badge-demo">DEMO DATA</span>}
      </td>
      <td>{athlete.ageCategory}</td>
      <td>{athlete.district}</td>
      <td>{categories.speed ?? '—'}</td>
      <td>{categories.lowerBodyPower ?? '—'}</td>
      <td>{categories.coreEndurance ?? '—'}</td>
      <td>{categories.movementControl ?? '—'}</td>
      <td>
        <strong style={{ color: 'var(--perf-green)', fontFamily: 'var(--font-mono)' }}>{index}</strong>
      </td>
      <td>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <motion.button
            type="button"
            className={`btn btn-sm ${shortlisted ? 'btn-green' : ''}`}
            whileTap={reduced ? undefined : { scale: 0.94 }}
            animate={reduced ? undefined : { scale: shortlisted ? [1, 1.05, 1] : 1 }}
            transition={{ duration: 0.2 }}
            onClick={() => onToggleShortlist(athlete.id)}
          >
            <Star size={14} fill={shortlisted ? 'currentColor' : 'none'} />{' '}
            {shortlisted ? 'Shortlisted' : 'Shortlist'}
          </motion.button>
          {onInspect && (
            <button
              type="button"
              className={`btn btn-sm ${isInspected ? 'btn-primary' : ''}`}
              onClick={() => onInspect(athlete.id)}
            >
              <Eye size={14} /> Review
            </button>
          )}
        </div>
      </td>
    </motion.tr>
  );
}
