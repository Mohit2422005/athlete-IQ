import {
  Activity,
  Award,
  BarChart3,
  CalendarPlus,
  Camera,
  Compass,
  GitCompare,
  Home,
  LayoutDashboard,
  QrCode,
  Search,
  Star,
  Trophy,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getHomeRouteForSession,
  hasPermission,
  resolveGuardedRoute,
} from './auth/rbac';
import { Header } from './components/layout/Header';
import { PublicQrPassportView } from './components/cards/PublicQrPassportView';
import { NavItem, Sidebar } from './components/layout/Sidebar';
import {
  AppMotionProvider,
  PageTransition,
} from './components/motion/MotionPrimitives';
import { AssessmentHubPage } from './pages/AssessmentHubPage';
import { CoachDashboardPage } from './pages/CoachDashboardPage';
import { DashboardPage } from './pages/DashboardPage';
import { GrowthPassportPage } from './pages/GrowthPassportPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LiveCameraPage } from './pages/LiveCameraPage';
import { LoginPage } from './pages/LoginPage';
import { ProgressPage } from './pages/ProgressPage';
import { RegistrationPage } from './pages/RegistrationPage';
import { ResultsPage } from './pages/ResultsPage';
import { TrainingRoadmapPage } from './pages/TrainingRoadmapPage';
import { VideoAnalysisPage } from './pages/VideoAnalysisPage';
import { decodePassportFromLocation, PassportSharePayload } from './services/qrService';
import {
  addAssessmentRecord,
  addAthleteRecord,
  addCoachNote,
  addCoachRecord,
  addTrialInvitation,
  deleteAthleteRecord,
  loadStore,
  loginAsAthlete,
  loginAsCoach,
  logoutSession,
  respondToTrialInvitation,
  saveStore,
  setAthleteCoachSharing,
  toggleShortlist,
} from './services/storageService';
import {
  AthleteIQStoreV1,
  FacilitatorSettings,
  LanguageCode,
} from './types/athlete';
import { AppRoute, CoachRoute, PageId } from './types/navigation';

const NAV_ITEMS: NavItem[] = [
  // Exact Athlete navigation: Home, Assessments, My Results, Growth Passport, Training, Progress, Leaderboard
  { id: '/athlete/dashboard', label: 'Home', icon: Home, role: 'ATHLETE' },
  { id: '/athlete/assessments', label: 'Assessments', icon: Activity, role: 'ATHLETE' },
  { id: '/athlete/results', label: 'My Results', icon: Award, role: 'ATHLETE' },
  { id: '/athlete/passport', label: 'Growth Passport', icon: QrCode, role: 'ATHLETE' },
  { id: '/athlete/training', label: 'Training', icon: Compass, role: 'ATHLETE' },
  { id: '/athlete/progress', label: 'Progress', icon: BarChart3, role: 'ATHLETE' },
  { id: '/athlete/leaderboard', label: 'Leaderboard', icon: Trophy, role: 'ATHLETE' },

  // Exact Coach navigation: Dashboard, Discover Athletes, Compare Athletes, Shortlisted, Trial Invitations
  { id: '/coach/dashboard', label: 'Dashboard', icon: LayoutDashboard, role: 'COACH' },
  { id: '/coach/discover', label: 'Discover Athletes', icon: Search, role: 'COACH' },
  { id: '/coach/compare', label: 'Compare Athletes', icon: GitCompare, role: 'COACH' },
  { id: '/coach/shortlisted', label: 'Shortlisted', icon: Star, role: 'COACH' },
  { id: '/coach/invitations', label: 'Trial Invitations', icon: CalendarPlus, role: 'COACH' },
];

const ATHLETE_MOBILE_TABS: { id: PageId; label: string; icon: typeof Home }[] = [
  { id: '/athlete/dashboard', label: 'Home', icon: Home },
  { id: '/athlete/assessments/live', label: 'Camera', icon: Camera },
  { id: '/athlete/results', label: 'My Results', icon: Award },
  { id: '/athlete/passport', label: 'Passport', icon: QrCode },
  { id: '/athlete/leaderboard', label: 'Ranks', icon: Trophy },
];

const COACH_MOBILE_TABS: { id: PageId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: '/coach/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: '/coach/discover', label: 'Discover', icon: Search },
  { id: '/coach/compare', label: 'Compare', icon: GitCompare },
  { id: '/coach/shortlisted', label: 'Shortlist', icon: Star },
  { id: '/coach/invitations', label: 'Invites', icon: CalendarPlus },
];

const APP_BASE = (import.meta.env.BASE_URL ?? '/').replace(/\/+$/, '');

function stripBase(pathname: string): string {
  if (APP_BASE && pathname.startsWith(APP_BASE)) {
    const rest = pathname.slice(APP_BASE.length);
    return rest || '/';
  }
  return pathname || '/';
}

function withBase(route: AppRoute): string {
  return APP_BASE ? `${APP_BASE}${route}` : route;
}

function readCurrentPath(): string {
  if (window.location.hash.startsWith('#passport')) {
    return '/athlete/passport';
  }
  const params = new URLSearchParams(window.location.search);
  const redirectedRoute = params.get('p');
  if (redirectedRoute && redirectedRoute.startsWith('/')) {
    return redirectedRoute;
  }
  const stripped = stripBase(window.location.pathname || '/');
  return stripped === '/' ? '/login' : stripped;
}

function syncBrowserUrl(route: AppRoute, replace = false): void {
  const fullRoute = withBase(route);
  const hash = window.location.hash;
  const targetUrl = hash ? `${fullRoute}${hash}` : fullRoute;
  if (window.location.pathname !== fullRoute || window.location.search.includes('p=')) {
    if (replace) {
      window.history.replaceState(null, '', targetUrl);
    } else {
      window.history.pushState(null, '', targetUrl);
    }
  }
}

export function App() {
  const [store, setStore] = useState<AthleteIQStoreV1>(() => loadStore());
  const session = store.authSession;

  const [requestedRoute, setRequestedRoute] = useState<string>(() => readCurrentPath());
  const [scannedPassport, setScannedPassport] = useState<PassportSharePayload | null>(() =>
    decodePassportFromLocation()
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [liveTestPreset, setLiveTestPreset] = useState<'squat' | 'situp'>('squat');
  const [videoTestPreset, setVideoTestPreset] = useState<'jump' | 'sprint'>('jump');
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  const guardedRoute = resolveGuardedRoute(session, requestedRoute);

  useEffect(() => {
    syncBrowserUrl(guardedRoute, true);
  }, [guardedRoute]);

  useEffect(() => {
    const syncLocation = () => {
      setRequestedRoute(readCurrentPath());
      setScannedPassport(decodePassportFromLocation());
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('popstate', syncLocation);
    window.addEventListener('hashchange', syncLocation);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('popstate', syncLocation);
      window.removeEventListener('hashchange', syncLocation);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const clearScannedPassport = () => {
    if (window.location.hash) {
      const fallbackPath =
        window.location.pathname && window.location.pathname !== '/'
          ? window.location.pathname
          : withBase('/login');
      window.history.replaceState(null, '', fallbackPath);
    }
    setScannedPassport(null);
  };

  const navigateTo = (
    target: AppRoute,
    presetTest?: 'squat' | 'situp' | 'jump' | 'sprint'
  ) => {
    if (presetTest === 'squat' || presetTest === 'situp') {
      setLiveTestPreset(presetTest);
    } else if (presetTest === 'jump' || presetTest === 'sprint') {
      setVideoTestPreset(presetTest);
    }
    const safeTarget = resolveGuardedRoute(session, target);
    setRequestedRoute(safeTarget);
    syncBrowserUrl(safeTarget, false);
  };

  const handleLogout = () => {
    const next = logoutSession(store);
    setStore(next);
    setRequestedRoute('/login');
    syncBrowserUrl('/login', true);
  };

  const handleLanguageChange = (lang: LanguageCode) => {
    const next = { ...store, language: lang };
    saveStore(next);
    setStore(next);
  };

  const handleUpdateFacilitator = (settings: FacilitatorSettings) => {
    const next = { ...store, facilitatorMode: settings };
    saveStore(next);
    setStore(next);
  };

  // Public opt-in QR passport view works on any phone camera scan without requiring login
  if (scannedPassport && (!session || guardedRoute === '/login' || session.role === 'COACH')) {
    return (
      <AppMotionProvider>
        <PageTransition routeKey="public-qr-passport">
          <PublicQrPassportView payload={scannedPassport} onClose={clearScannedPassport} />
        </PageTransition>
      </AppMotionProvider>
    );
  }

  // Unauthenticated -> render Role Selection & Demo Login screen
  if (!session || guardedRoute === '/login') {
    return (
      <AppMotionProvider>
        <PageTransition routeKey="/login">
          <LoginPage
            demoAthletes={store.athletes.filter((a) => a.isDemo)}
            demoCoaches={store.coaches.filter((c) => c.isDemo)}
            onDemoAthleteLogin={(athlete) => {
              const next = loginAsAthlete(store, athlete);
              setStore(next);
              const home = getHomeRouteForSession(next.authSession);
              setRequestedRoute(home);
              syncBrowserUrl(home, true);
            }}
            onDemoCoachLogin={(coach) => {
              const next = loginAsCoach(store, coach);
              setStore(next);
              const home = getHomeRouteForSession(next.authSession);
              setRequestedRoute(home);
              syncBrowserUrl(home, true);
            }}
            onRegisterNewAthlete={(athlete) => {
              const next = addAthleteRecord(store, athlete);
              setStore(next);
              setRequestedRoute('/athlete/dashboard');
              syncBrowserUrl('/athlete/dashboard', true);
            }}
            onRegisterNewCoach={(coach) => {
              const next = addCoachRecord(store, coach);
              setStore(next);
              setRequestedRoute('/coach/dashboard');
              syncBrowserUrl('/coach/dashboard', true);
            }}
          />
        </PageTransition>
      </AppMotionProvider>
    );
  }

  const activeAthlete =
    session.role === 'ATHLETE'
      ? store.athletes.find((a) => a.id === session.athleteId) ?? null
      : null;

  const activeCoach =
    session.role === 'COACH'
      ? store.coaches.find((c) => c.id === session.coachId) ?? null
      : null;

  const pendingInviteCount = activeAthlete
    ? store.trialInvitations.filter(
        (inv) => inv.athleteId === activeAthlete.id && inv.status === 'INVITED'
      ).length
    : 0;

  const mobileTabs = session.role === 'COACH' ? COACH_MOBILE_TABS : ATHLETE_MOBILE_TABS;

  return (
    <AppMotionProvider>
      <div className="app-shell">
        <Sidebar
          items={NAV_ITEMS}
          activePage={guardedRoute}
          session={session}
          mobileOpen={mobileMenuOpen}
          onSelect={navigateTo}
          onLogout={handleLogout}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="main-area">
          <Header
            session={session}
            pendingInviteCount={pendingInviteCount}
            isOnline={isOnline}
            language={store.language}
            facilitatorMode={store.facilitatorMode}
            onLanguageChange={handleLanguageChange}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onLogout={handleLogout}
            onOpenInvitations={() => {
              if (hasPermission(session, 'athlete:dashboard')) {
                navigateTo('/athlete/dashboard');
                requestAnimationFrame(() => {
                  document.getElementById('trial-invitations')?.scrollIntoView({ behavior: 'smooth' });
                });
              }
            }}
          />

          <main className="page-content">
            <PageTransition routeKey={guardedRoute}>
          {/* ATHLETE PROTECTED ROUTES (/athlete/*) */}
          {guardedRoute === '/athlete/dashboard' && hasPermission(session, 'athlete:dashboard') && (
            <DashboardPage
              store={store}
              onNavigate={navigateTo}
              onImportStore={(next) => {
                saveStore(next);
                setStore(next);
              }}
              onToggleCoachSharing={(athleteId, shared) =>
                setStore((s) => setAthleteCoachSharing(s, athleteId, shared))
              }
              onUpdateFacilitator={handleUpdateFacilitator}
              onSelectActiveAthlete={(id) => {
                const target = store.athletes.find((a) => a.id === id);
                if (target) {
                  setStore((s) => loginAsAthlete(s, target));
                }
              }}
              onRespondInvitation={(inviteId, decision) =>
                setStore((s) => respondToTrialInvitation(s, inviteId, decision))
              }
            />
          )}

          {guardedRoute === '/athlete/register' && hasPermission(session, 'athlete:profile') && (
            <RegistrationPage
              activeAthlete={activeAthlete}
              defaultFacilitatorName={
                store.facilitatorMode?.enabled ? store.facilitatorMode.facilitatorName : ''
              }
              onRegister={(athlete) => setStore((s) => addAthleteRecord(s, athlete))}
              onDeleteAthlete={(id) => {
                const next = deleteAthleteRecord(store, id);
                setStore(next);
                if (!next.authSession) {
                  setRequestedRoute('/login');
                  syncBrowserUrl('/login', true);
                }
              }}
            />
          )}

          {guardedRoute === '/athlete/assessments' && hasPermission(session, 'athlete:assessments') && (
            <AssessmentHubPage onNavigate={navigateTo} />
          )}

          {guardedRoute === '/athlete/assessments/live' && hasPermission(session, 'athlete:live_camera') && (
            <LiveCameraPage
              activeAthlete={activeAthlete}
              language={store.language}
              initialTest={liveTestPreset}
              onSaveAssessment={(rec) => setStore((s) => addAssessmentRecord(s, rec))}
            />
          )}

          {guardedRoute === '/athlete/assessments/video' && hasPermission(session, 'athlete:video_analysis') && (
            <VideoAnalysisPage
              activeAthlete={activeAthlete}
              language={store.language}
              initialTest={videoTestPreset}
              onSaveAssessment={(rec) => setStore((s) => addAssessmentRecord(s, rec))}
            />
          )}

          {guardedRoute === '/athlete/results' && hasPermission(session, 'athlete:results') && (
            <ResultsPage activeAthlete={activeAthlete} assessments={store.assessments} />
          )}

          {guardedRoute === '/athlete/passport' && hasPermission(session, 'athlete:passport') && (
            <GrowthPassportPage
              activeAthlete={activeAthlete}
              assessments={store.assessments}
              onTogglePublic={(athleteId, isPublic) => {
                if (!hasPermission(session, 'athlete:sharing_controls')) return;
                const next = {
                  ...store,
                  athletes: store.athletes.map((a) =>
                    a.id === athleteId ? { ...a, isPublicPassport: isPublic } : a
                  ),
                };
                saveStore(next);
                setStore(next);
              }}
              onToggleCoachSharing={(athleteId, shared) =>
                setStore((s) => setAthleteCoachSharing(s, athleteId, shared))
              }
            />
          )}

          {guardedRoute === '/athlete/training' && hasPermission(session, 'athlete:training') && (
            <TrainingRoadmapPage activeAthlete={activeAthlete} assessments={store.assessments} />
          )}

          {guardedRoute === '/athlete/progress' && hasPermission(session, 'athlete:progress') && (
            <ProgressPage activeAthlete={activeAthlete} assessments={store.assessments} />
          )}

          {guardedRoute === '/athlete/leaderboard' && hasPermission(session, 'athlete:leaderboard') && (
            <LeaderboardPage athletes={store.athletes} assessments={store.assessments} />
          )}

          {/* COACH PROTECTED ROUTES (/coach/*) */}
          {(guardedRoute === '/coach/dashboard' ||
            guardedRoute === '/coach/discover' ||
            guardedRoute === '/coach/compare' ||
            guardedRoute === '/coach/shortlisted' ||
            guardedRoute === '/coach/invitations') &&
            hasPermission(session, 'coach:dashboard') && (
              <CoachDashboardPage
                store={store}
                activeCoach={activeCoach}
                activeRoute={guardedRoute as CoachRoute}
                onNavigateCoach={(route) => navigateTo(route)}
                onToggleShortlist={(id) => setStore((s) => toggleShortlist(s, id))}
                onInviteTrial={(inv) => setStore((s) => addTrialInvitation(s, inv))}
                onAddCoachNote={(note) => setStore((s) => addCoachNote(s, note))}
              />
            )}
            </PageTransition>
          </main>
        </div>

        <nav className="mobile-bottom-nav" aria-label="Quick Mobile Navigation">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                className={`mobile-bottom-btn ${guardedRoute === tab.id ? 'active' : ''}`}
                onClick={() => navigateTo(tab.id)}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </AppMotionProvider>
  );
}
export default App;
