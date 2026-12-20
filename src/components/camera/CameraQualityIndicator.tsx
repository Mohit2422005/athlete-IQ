import { AlertTriangle, Camera, CheckCircle2 } from 'lucide-react';
import { CameraQualityReport } from '../../types/pose';

interface CameraQualityIndicatorProps {
  quality: CameraQualityReport | null;
}

export function CameraQualityIndicator({ quality }: CameraQualityIndicatorProps) {
  if (!quality) {
    return (
      <div className="metric-tile white">
        <span className="metric-label">Camera Tracking Status</span>
        <span className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
          <Camera size={15} /> Waiting for camera frames...
        </span>
      </div>
    );
  }

  const visPct = Math.round(quality.avgVisibility * 100);
  const barColor =
    visPct >= 60 ? 'var(--perf-green)' : visPct >= 36 ? 'var(--warn-amber)' : 'var(--error-red)';

  return (
    <div className="metric-tile white" style={{ gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="metric-label">Camera Tracking Status</span>
        <span
          className={`badge ${quality.isAcceptable ? 'badge-green' : 'badge-amber'}`}
          style={{ width: 'fit-content' }}
        >
          {quality.isAcceptable ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
          {quality.isAcceptable ? 'FRAMING OK' : quality.guidanceKey.replace('_', ' ').toUpperCase()}
        </span>
      </div>

      <div className="progress-bar-track" style={{ height: 6 }} aria-hidden="true">
        <div
          className="progress-bar-fill"
          style={{
            width: `${Math.min(100, Math.max(0, visPct))}%`,
            background: barColor,
            transition: 'width 0.18s ease, background-color 0.2s ease',
          }}
        />
      </div>

      <span className="muted" style={{ fontSize: '0.82rem' }}>
        Visibility confidence: <strong>{visPct}%</strong> &middot; People detected: {quality.personCount}
      </span>
    </div>
  );
}
