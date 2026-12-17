import { Eye, Star } from 'lucide-react';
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
  return (
    <tr>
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
          <button
            className={`btn btn-sm ${shortlisted ? 'btn-green' : ''}`}
            onClick={() => onToggleShortlist(athlete.id)}
          >
            <Star size={14} /> {shortlisted ? 'Shortlisted' : 'Shortlist'}
          </button>
          {onInspect && (
            <button
              className={`btn btn-sm ${isInspected ? 'btn-primary' : ''}`}
              onClick={() => onInspect(athlete.id)}
            >
              <Eye size={14} /> Review
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
