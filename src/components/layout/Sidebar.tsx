import { LogOut, LucideIcon, X } from 'lucide-react';
import { AuthSession } from '../../types/athlete';
import { PageId } from '../../types/navigation';

export interface NavItem {
  id: PageId;
  label: string;
  icon: LucideIcon;
  role: 'ATHLETE' | 'COACH';
}

interface SidebarProps {
  items: NavItem[];
  activePage: PageId;
  session: Exclude<AuthSession, null>;
  mobileOpen: boolean;
  onSelect: (id: PageId) => void;
  onLogout: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  items,
  activePage,
  session,
  mobileOpen,
  onSelect,
  onLogout,
  onCloseMobile,
}: SidebarProps) {
  const visibleItems = items.filter((item) => item.role === session.role);

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="brand">
            <div className="brand-mark">IQ</div>
            <div>
              <div className="brand-title">ATHLETE IQ</div>
              <div className="brand-sub">
                {session.role === 'ATHLETE' ? 'Athlete Session' : 'Coach Session'}
              </div>
            </div>
          </div>
          {mobileOpen && (
            <button
              className="btn btn-sm mobile-menu-btn"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <nav className="nav-list" aria-label="Main Navigation">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-btn ${activePage === item.id ? 'active' : ''}`}
                onClick={() => {
                  onSelect(item.id);
                  onCloseMobile();
                }}
                aria-current={activePage === item.id ? 'page' : undefined}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="card-muted" style={{ marginTop: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="metric-label">
            Role: {session.role}
          </div>
          <div className="muted" style={{ fontSize: '0.76rem' }}>
            {session.role === 'ATHLETE'
              ? 'Demo RBAC: Athlete routes (/athlete/*) enabled. Coach routes blocked.'
              : 'Demo RBAC: Coach routes (/coach/*) enabled. Athlete assessment routes blocked.'}
          </div>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={() => {
              onCloseMobile();
              onLogout();
            }}
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>
    </>
  );
}
