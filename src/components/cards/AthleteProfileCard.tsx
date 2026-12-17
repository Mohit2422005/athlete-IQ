import { MapPin, School, ShieldCheck } from 'lucide-react';
import { AthleteProfile } from '../../types/athlete';

interface AthleteProfileCardProps {
  athlete: AthleteProfile;
  fitnessIndex: number | null;
  assessmentCount: number;
}

export function AthleteProfileCard({
  athlete,
  fitnessIndex,
  assessmentCount,
}: AthleteProfileCardProps) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h3 className="card-title" style={{ fontSize: '1.2rem' }}>
              {athlete.displayName}
            </h3>
            <span className="badge badge-coral">{athlete.ageCategory}</span>
            {athlete.isDemo && <span className="badge badge-demo">DEMO DATA</span>}
          </div>
          <div className="muted" style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 6, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <MapPin size={14} /> {athlete.district}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <School size={14} /> {athlete.schoolOrCollege}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <ShieldCheck size={14} /> {athlete.id}
            </span>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div className="metric-label">Fitness Index</div>
          <div className="metric-value green" style={{ fontSize: '2rem' }}>
            {fitnessIndex ?? '—'}
          </div>
          <div className="muted">{assessmentCount} recorded test(s)</div>
        </div>
      </div>
    </div>
  );
}
