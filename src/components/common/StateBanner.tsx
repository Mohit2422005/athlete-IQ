import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { ReactNode } from 'react';

interface StateBannerProps {
  variant: 'loading' | 'empty' | 'error';
  title: string;
  message?: string;
  action?: ReactNode;
}

export function StateBanner({ variant, title, message, action }: StateBannerProps) {
  const Icon =
    variant === 'loading' ? Loader2 : variant === 'error' ? AlertTriangle : Inbox;
  const alertClass =
    variant === 'error' ? 'alert alert-error' : 'alert alert-info';

  return (
    <div className={alertClass} role={variant === 'error' ? 'alert' : 'status'}>
      <Icon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1 }}>
        <strong style={{ display: 'block' }}>{title}</strong>
        {message && <span className="muted">{message}</span>}
      </div>
      {action}
    </div>
  );
}
