import { AlertTriangle, CheckCircle2, Camera } from 'lucide-react';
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

  return (
    <div className="metric-tile white">
      <span className="metric-label">Camera Tracking Status</span>
      <span
        className={`badge ${quality.isAcceptable ? 'badge-green' : 'badge-amber'}`}
        style={{ width: 'fit-content', marginTop: 6 }}
      >
        {quality.isAcceptable ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
        {quality.isAcceptable ? 'FRAMING OK' : quality.guidanceKey.replace('_', ' ').toUpperCase()}
      </span>
      <span className="muted" style={{ marginTop: 6 }}>
        Visibility: {Math.round(quality.avgVisibility * 100)}% · People detected: {quality.personCount}
      </span>
    </div>
  );
}
