import { AssessmentRecord, AthleteProfile, AuthSession } from '../types/athlete';
import { AppRoute, AthleteRoute, CoachRoute } from '../types/navigation';

export type PermissionKey =
  | 'athlete:dashboard'
  | 'athlete:profile'
  | 'athlete:assessments'
  | 'athlete:live_camera'
  | 'athlete:video_analysis'
  | 'athlete:results'
  | 'athlete:passport'
  | 'athlete:training'
  | 'athlete:progress'
  | 'athlete:leaderboard'
  | 'athlete:sharing_controls'
  | 'coach:dashboard'
  | 'coach:discover'
  | 'coach:compare'
  | 'coach:shortlist'
  | 'coach:invitations'
  | 'coach:notes';

const ATHLETE_PERMISSIONS: ReadonlySet<PermissionKey> = new Set([
  'athlete:dashboard',
  'athlete:profile',
  'athlete:assessments',
  'athlete:live_camera',
  'athlete:video_analysis',
  'athlete:results',
  'athlete:passport',
  'athlete:training',
  'athlete:progress',
  'athlete:leaderboard',
  'athlete:sharing_controls',
]);

const COACH_PERMISSIONS: ReadonlySet<PermissionKey> = new Set([
  'coach:dashboard',
  'coach:discover',
  'coach:compare',
  'coach:shortlist',
  'coach:invitations',
  'coach:notes',
]);

export const ATHLETE_ROUTES: readonly AthleteRoute[] = [
  '/athlete/dashboard',
  '/athlete/register',
  '/athlete/assessments',
  '/athlete/assessments/live',
  '/athlete/assessments/video',
  '/athlete/results',
  '/athlete/passport',
  '/athlete/training',
  '/athlete/progress',
  '/athlete/leaderboard',
];

export const COACH_ROUTES: readonly CoachRoute[] = [
  '/coach/dashboard',
  '/coach/discover',
  '/coach/compare',
  '/coach/shortlisted',
  '/coach/invitations',
];

export function hasPermission(session: AuthSession, permission: PermissionKey): boolean {
  if (!session) return false;
  if (session.role === 'ATHLETE') {
    return ATHLETE_PERMISSIONS.has(permission);
  }
  return COACH_PERMISSIONS.has(permission);
}

export function getHomeRouteForSession(session: AuthSession): AppRoute {
  if (!session) return '/login';
  return session.role === 'ATHLETE' ? '/athlete/dashboard' : '/coach/dashboard';
}

export function isAthleteRoute(path: string): path is AthleteRoute {
  return (ATHLETE_ROUTES as readonly string[]).includes(path);
}

export function isCoachRoute(path: string): path is CoachRoute {
  return (COACH_ROUTES as readonly string[]).includes(path);
}

/**
 * Enforces role-based route protection across /athlete/* and /coach/* namespaces.
 */
export function resolveGuardedRoute(session: AuthSession, requestedPath: string): AppRoute {
  if (!session) {
    return '/login';
  }
  if (session.role === 'ATHLETE') {
    return isAthleteRoute(requestedPath) ? requestedPath : '/athlete/dashboard';
  }
  return isCoachRoute(requestedPath) ? requestedPath : '/coach/dashboard';
}

/**
 * Returns ONLY voluntarily shared athlete profiles for an authorized COACH session.
 * Private (unshared) athletes are strictly excluded.
 */
export function getAuthorizedSharedAthletes(
  session: AuthSession,
  athletes: AthleteProfile[]
): AthleteProfile[] {
  if (!hasPermission(session, 'coach:discover')) {
    return [];
  }
  return athletes.filter((a) => a.sharedWithCoaches === true);
}

/**
 * Returns assessment records ONLY if the session is an authorized COACH
 * and the target athlete has explicitly opted into sharing.
 */
export function getAuthorizedCoachAssessments(
  session: AuthSession,
  athlete: AthleteProfile | undefined,
  assessments: AssessmentRecord[]
): AssessmentRecord[] {
  if (!hasPermission(session, 'coach:discover') || !athlete || athlete.sharedWithCoaches !== true) {
    return [];
  }
  return assessments.filter((r) => r.athleteId === athlete.id);
}

export const RBAC_SECURITY_DISCLAIMER =
  'Hackathon Demo Notice: Role selection and demo login are stored in Browser LocalStorage and are NOT production-grade authentication or server-enforced access control.';
