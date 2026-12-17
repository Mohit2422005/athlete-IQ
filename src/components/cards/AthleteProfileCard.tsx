import { MapPin, School, ShieldCheck } from 'lucide-react';
import { AthleteProfile } from '../../types/athlete';
import { AnimatedProgressRing } from '../charts/AnimatedMetrics';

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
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
          <div className="muted" style={{ marginTop: 6, fontSize: '0.82rem' }}>
            {assessmentCount} recorded assessment{assessmentCount === 1 ? '' : 's'}
          </div>
        </div>

        <AnimatedProgressRing
          value={fitnessIndex}
          size={98}
          strokeWidth={8}
          tone="green"
          sublabel="INDEX"
        />
      </div>
    </div>
  );
}
