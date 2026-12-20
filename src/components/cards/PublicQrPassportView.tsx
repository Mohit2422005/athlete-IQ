import { ArrowLeft, MapPin, QrCode, School, ShieldCheck } from 'lucide-react';
import { BENCHMARK_DISCLAIMER } from '../../config/benchmarks';
import { PassportSharePayload } from '../../services/qrService';
import { AnimatedProgressRing } from '../charts/AnimatedMetrics';

interface PublicQrPassportViewProps {
  payload: PassportSharePayload;
  onClose: () => void;
}

export function PublicQrPassportView({ payload, onClose }: PublicQrPassportViewProps) {
  const categories = [
    { label: 'Movement Control', value: payload.categories.movementControl, color: 'var(--perf-green)' },
    { label: 'Core Endurance', value: payload.categories.coreEndurance, color: 'var(--warn-amber)' },
    { label: 'Lower-Body Power', value: payload.categories.lowerBodyPower, color: 'var(--perf-green)' },
    { label: 'Speed', value: payload.categories.speed, color: 'var(--action-coral)' },
  ];

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '24px 16px 40px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <QrCode size={20} color="var(--action-coral)" />
          <strong style={{ letterSpacing: '-0.02em', fontSize: '1.05rem' }}>
            ATHLETE IQ &middot; PUBLIC QR PASSPORT
          </strong>
        </div>
        <button type="button" className="btn btn-sm" onClick={onClose}>
          <ArrowLeft size={14} /> Open Athlete IQ App
        </button>
      </div>

      <section className="passport-3d-card" style={{ padding: 0 }}>
        <div className="passport-card-inner">
          <div className="passport-card-head">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="badge badge-coral">{payload.age}</span>
                <span className="badge badge-green">OPT-IN QR SHARE</span>
                {payload.demo && <span className="badge badge-demo">DEMO DATA</span>}
              </div>
              <h1 className="passport-athlete-name" style={{ fontSize: '1.5rem' }}>
                {payload.name}
              </h1>
              <div className="muted" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: '0.86rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <ShieldCheck size={14} /> {payload.id}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <MapPin size={14} /> {payload.district}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <School size={14} /> {payload.school}
                </span>
              </div>
            </div>

            <AnimatedProgressRing
              value={payload.fitnessIndex}
              size={102}
              strokeWidth={9}
              tone="green"
              sublabel="INDEX"
            />
          </div>

          <div className="passport-pillar-grid">
            {categories.map((cat) => (
              <div key={cat.label} className="passport-pillar-chip">
                <span className="metric-label" style={{ fontSize: '0.68rem' }}>
                  {cat.label}
                </span>
                <strong
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '1.1rem',
                    color: cat.value === null ? 'var(--text-secondary)' : cat.color,
                  }}
                >
                  {cat.value === null ? '—' : `${cat.value}/100`}
                </strong>
              </div>
            ))}
          </div>

          <div className="alert alert-info" style={{ fontSize: '0.82rem' }}>
            <span>
              <strong>Verified QR Snapshot:</strong> {BENCHMARK_DISCLAIMER} No raw video or personal contact information is exposed.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
