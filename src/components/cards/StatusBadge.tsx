import { AlertTriangle, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';

interface StatusBadgeProps {
  status: 'VERIFIED_SESSION' | 'FLAGGED' | 'UNRELIABLE' | 'HIGH' | 'MODERATE' | 'LOW';
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  if (status === 'VERIFIED_SESSION' || status === 'HIGH') {
    return (
      <span className="badge badge-green">
        <CheckCircle2 size={12} /> {label ?? status.replace('_', ' ')}
      </span>
    );
  }
  if (status === 'MODERATE') {
    return (
      <span className="badge badge-amber">
        <Clock size={12} /> {label ?? status}
      </span>
    );
  }
  if (status === 'FLAGGED') {
    return (
      <span className="badge badge-amber">
        <AlertTriangle size={12} /> {label ?? 'FLAGGED'}
      </span>
    );
  }
  return (
    <span className="badge badge-red">
      <ShieldAlert size={12} /> {label ?? status}
    </span>
  );
}
