import { Bell, LogOut, Menu, Shield, Users, Wifi, WifiOff } from 'lucide-react';
import { I18N_MAP } from '../../config/i18n';
import {
  AuthSession,
  FacilitatorSettings,
  LanguageCode,
} from '../../types/athlete';

interface HeaderProps {
  session: Exclude<AuthSession, null>;
  pendingInviteCount?: number;
  isOnline: boolean;
  language: LanguageCode;
  facilitatorMode?: FacilitatorSettings;
  onLanguageChange: (lang: LanguageCode) => void;
  onOpenMobileMenu: () => void;
  onOpenInvitations?: () => void;
  onLogout: () => void;
}

export function Header({
  session,
  pendingInviteCount = 0,
  isOnline,
  language,
  facilitatorMode,
  onLanguageChange,
  onOpenMobileMenu,
  onOpenInvitations,
  onLogout,
}: HeaderProps) {
  return (
    <header className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button
          className="btn btn-sm mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={16} />
        </button>

        {session.role === 'ATHLETE' ? (
          <>
            <span className="badge badge-coral">ATHLETE</span>
            <span className="badge badge-neutral">
              <strong style={{ color: 'var(--text-primary)' }}>{session.displayName}</strong>
            </span>
            {session.isDemo && <span className="badge badge-demo">DEMO ACCOUNT</span>}
            {pendingInviteCount > 0 && (
              <button
                type="button"
                className="badge badge-coral"
                style={{ cursor: 'pointer', fontWeight: 700 }}
                onClick={onOpenInvitations}
              >
                <Bell size={12} /> {pendingInviteCount} Trial Invite{pendingInviteCount > 1 ? 's' : ''}
              </button>
            )}
            {facilitatorMode?.enabled && (
              <span className="badge badge-neutral">
                <Users size={12} /> Facilitator
                {facilitatorMode.facilitatorName ? `: ${facilitatorMode.facilitatorName}` : ' Mode'}
              </span>
            )}
          </>
        ) : (
          <>
            <span className="badge badge-green">
              <Shield size={12} /> COACH
            </span>
            <span className="badge badge-neutral">
              <strong style={{ color: 'var(--text-primary)' }}>{session.displayName}</strong>
            </span>
            {session.isDemo && <span className="badge badge-demo">DEMO ACCOUNT</span>}
          </>
        )}

        <span className={`badge ${isOnline ? 'badge-green' : 'badge-amber'}`}>
          {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
          {isOnline ? 'Online · Local AI Ready' : 'Offline Mode'}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label htmlFor="lang-select" className="muted" style={{ fontWeight: 600 }}>
            Voice / UI:
          </label>
          <select
            id="lang-select"
            className="select"
            style={{ width: 'auto', minHeight: 36, padding: '6px 10px' }}
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
          >
            {(Object.keys(I18N_MAP) as LanguageCode[]).map((code) => (
              <option key={code} value={code}>
                {I18N_MAP[code].langName}
              </option>
            ))}
          </select>
        </div>

        <button type="button" className="btn btn-sm btn-danger" onClick={onLogout}>
          <LogOut size={14} /> Logout
        </button>
      </div>
    </header>
  );
}
