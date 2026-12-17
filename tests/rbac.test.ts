import { describe, expect, it, vi } from 'vitest';
import {
  getAuthorizedCoachAssessments,
  getAuthorizedSharedAthletes,
  getHomeRouteForSession,
  hasPermission,
  resolveGuardedRoute,
} from '../src/auth/rbac';
import {
  addAssessmentRecord,
  addCoachNote,
  createInitialStore,
  loginAsAthlete,
  loginAsCoach,
  logoutSession,
  toggleShortlist,
} from '../src/services/storageService';

describe('RBAC Acceptance Tests (TEST DATA)', () => {
  const setupStorage = () => {
    const mem: Record<string, string> = {};
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => mem[k] ?? null,
        setItem: (k: string, v: string) => {
          mem[k] = v;
        },
      },
    });
  };

  it('routes athlete login to /athlete/dashboard and blocks /coach/* routes', () => {
    setupStorage();
    const base = createInitialStore();
    const store = loginAsAthlete(base, base.athletes[0]);

    expect(getHomeRouteForSession(store.authSession)).toBe('/athlete/dashboard');
    expect(resolveGuardedRoute(store.authSession, '/coach/dashboard')).toBe('/athlete/dashboard');
    expect(resolveGuardedRoute(store.authSession, '/coach/discover')).toBe('/athlete/dashboard');
    expect(hasPermission(store.authSession, 'athlete:live_camera')).toBe(true);
    expect(hasPermission(store.authSession, 'coach:discover')).toBe(false);

    // Athlete cannot invoke coach shortlist action
    const blockedShortlist = toggleShortlist(store, base.athletes[0].id);
    expect(blockedShortlist.shortlistedAthleteIds).toHaveLength(0);
  });

  it('routes coach login to /coach/dashboard and blocks /athlete/* assessment routes', () => {
    setupStorage();
    const base = createInitialStore();
    const store = loginAsCoach(base, base.coaches[0]);

    expect(getHomeRouteForSession(store.authSession)).toBe('/coach/dashboard');
    expect(resolveGuardedRoute(store.authSession, '/athlete/dashboard')).toBe('/coach/dashboard');
    expect(resolveGuardedRoute(store.authSession, '/athlete/assessments/live')).toBe('/coach/dashboard');
    expect(hasPermission(store.authSession, 'coach:discover')).toBe(true);
    expect(hasPermission(store.authSession, 'athlete:live_camera')).toBe(false);

    // Coach cannot add an athlete assessment record
    const beforeCount = store.assessments.length;
    const blockedAssess = addAssessmentRecord(store, {
      ...store.assessments[0],
      id: 'BLOCKED-ASM',
    });
    expect(blockedAssess.assessments).toHaveLength(beforeCount);
  });

  it('clears demo session on logout and redirects guarded routes to /login', () => {
    setupStorage();
    const base = createInitialStore();
    const loggedIn = loginAsCoach(base, base.coaches[0]);
    const loggedOut = logoutSession(loggedIn);

    expect(loggedOut.authSession).toBeNull();
    expect(resolveGuardedRoute(loggedOut.authSession, '/athlete/dashboard')).toBe('/login');
    expect(resolveGuardedRoute(loggedOut.authSession, '/coach/dashboard')).toBe('/login');
  });

  it('prevents coach from viewing unshared private athletes while permitting shared profiles', () => {
    setupStorage();
    const base = createInitialStore();
    const coachStore = loginAsCoach(base, base.coaches[0]);

    // DEMO-MH-003 has sharedWithCoaches: false; DEMO-TN-001 has sharedWithCoaches: true
    const privateAthlete = coachStore.athletes.find((a) => a.id === 'DEMO-MH-003')!;
    const sharedAthlete = coachStore.athletes.find((a) => a.id === 'DEMO-TN-001')!;

    const visible = getAuthorizedSharedAthletes(coachStore.authSession, coachStore.athletes);
    expect(visible.some((a) => a.id === privateAthlete.id)).toBe(false);
    expect(visible.some((a) => a.id === sharedAthlete.id)).toBe(true);

    expect(
      getAuthorizedCoachAssessments(coachStore.authSession, privateAthlete, coachStore.assessments)
    ).toHaveLength(0);
    expect(
      getAuthorizedCoachAssessments(coachStore.authSession, sharedAthlete, coachStore.assessments)
        .length
    ).toBeGreaterThan(0);

    // Coach note blocked for unshared private athlete, allowed for shared athlete
    const afterPrivateNote = addCoachNote(coachStore, {
      id: 'N-PRIV',
      athleteId: privateAthlete.id,
      coachId: coachStore.coaches[0].id,
      coachName: coachStore.coaches[0].displayName,
      note: 'Should be blocked',
      createdAt: '2026-12-17T10:00:00.000Z',
    });
    expect(afterPrivateNote.coachNotes).toHaveLength(0);

    const afterSharedNote = addCoachNote(coachStore, {
      id: 'N-SHARED',
      athleteId: sharedAthlete.id,
      coachId: coachStore.coaches[0].id,
      coachName: coachStore.coaches[0].displayName,
      note: 'Strong squat depth',
      createdAt: '2026-12-17T10:00:00.000Z',
    });
    expect(afterSharedNote.coachNotes).toHaveLength(1);
  });
});
