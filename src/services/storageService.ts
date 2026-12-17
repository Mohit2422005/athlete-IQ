import { hasPermission } from '../auth/rbac';
import { DEMO_ASSESSMENTS, DEMO_ATHLETES, DEMO_COACHES } from '../data/demoAthletes';
import {
  AssessmentRecord,
  AthleteIQStoreV1,
  AthleteProfile,
  AuthSession,
  CoachNote,
  CoachProfile,
  LanguageCode,
  TrialInvitation,
} from '../types/athlete';

const STORAGE_KEY = 'athlete_iq_store_v1';

function normalizeTrialInvitations(items: unknown): TrialInvitation[] {
  if (!Array.isArray(items)) return [];
  return items.map((raw) => {
    const inv = raw as Omit<TrialInvitation, 'status'> & { status?: unknown };
    const rawStatus = String(inv.status ?? 'INVITED');
    const status: TrialInvitation['status'] =
      rawStatus === 'ACCEPTED' || rawStatus === 'CONFIRMED'
        ? 'ACCEPTED'
        : rawStatus === 'REJECTED' || rawStatus === 'DECLINED'
          ? 'REJECTED'
          : 'INVITED';
    return { ...inv, status };
  });
}

export function createInitialStore(): AthleteIQStoreV1 {
  return {
    schemaVersion: 1,
    // Start logged out so the user explicitly chooses Athlete or Coach demo role
    authSession: null,
    athletes: [...DEMO_ATHLETES],
    assessments: [...DEMO_ASSESSMENTS],
    activeAthleteId: null,
    coaches: [...DEMO_COACHES],
    activeCoachId: null,
    coachNotes: [],
    language: 'en',
    shortlistedAthleteIds: [],
    trialInvitations: [],
    facilitatorMode: { enabled: false, facilitatorName: '', centerName: '' },
  };
}

export function loadStore(): AthleteIQStoreV1 {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialStore();
      saveStore(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<AthleteIQStoreV1>;
    if (
      parsed.schemaVersion !== 1 ||
      !Array.isArray(parsed.athletes) ||
      !Array.isArray(parsed.assessments)
    ) {
      const initial = createInitialStore();
      saveStore(initial);
      return initial;
    }
    const existingCoaches = Array.isArray(parsed.coaches) ? parsed.coaches : [];
    const coaches = [
      ...existingCoaches,
      ...DEMO_COACHES.filter((dc) => !existingCoaches.some((c) => c.id === dc.id)),
    ];

    return {
      schemaVersion: 1,
      authSession: parsed.authSession ?? null,
      athletes: parsed.athletes,
      assessments: parsed.assessments,
      activeAthleteId: parsed.activeAthleteId ?? null,
      coaches,
      activeCoachId: parsed.activeCoachId ?? null,
      coachNotes: Array.isArray(parsed.coachNotes) ? parsed.coachNotes : [],
      language: parsed.language ?? 'en',
      shortlistedAthleteIds: Array.isArray(parsed.shortlistedAthleteIds)
        ? parsed.shortlistedAthleteIds
        : [],
      trialInvitations: normalizeTrialInvitations(parsed.trialInvitations),
      facilitatorMode: parsed.facilitatorMode ?? {
        enabled: false,
        facilitatorName: '',
        centerName: '',
      },
    };
  } catch {
    return createInitialStore();
  }
}

export function saveStore(store: AthleteIQStoreV1): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function exportStoreJson(store: AthleteIQStoreV1): string {
  return JSON.stringify(store, null, 2);
}

export function parseImportedStoreJson(jsonText: string): AthleteIQStoreV1 {
  const parsed = JSON.parse(jsonText) as Partial<AthleteIQStoreV1>;
  if (
    parsed.schemaVersion !== 1 ||
    !Array.isArray(parsed.athletes) ||
    !Array.isArray(parsed.assessments)
  ) {
    throw new Error('Invalid Athlete IQ JSON export (schemaVersion 1 required).');
  }
  return {
    schemaVersion: 1,
    authSession: parsed.authSession ?? null,
    athletes: parsed.athletes,
    assessments: parsed.assessments,
    activeAthleteId: parsed.activeAthleteId ?? null,
    coaches: (() => {
      const existing = Array.isArray(parsed.coaches) ? parsed.coaches : [];
      return [
        ...existing,
        ...DEMO_COACHES.filter((dc) => !existing.some((c) => c.id === dc.id)),
      ];
    })(),
    activeCoachId: parsed.activeCoachId ?? null,
    coachNotes: Array.isArray(parsed.coachNotes) ? parsed.coachNotes : [],
    language: (parsed.language as LanguageCode) ?? 'en',
    shortlistedAthleteIds: Array.isArray(parsed.shortlistedAthleteIds)
      ? parsed.shortlistedAthleteIds
      : [],
    trialInvitations: normalizeTrialInvitations(parsed.trialInvitations),
    facilitatorMode: parsed.facilitatorMode ?? {
      enabled: false,
      facilitatorName: '',
      centerName: '',
    },
  };
}

export function loginAsAthlete(
  store: AthleteIQStoreV1,
  athlete: AthleteProfile
): AthleteIQStoreV1 {
  const session: AuthSession = {
    role: 'ATHLETE',
    athleteId: athlete.id,
    displayName: athlete.displayName,
    isDemo: athlete.isDemo,
    loggedInAt: new Date().toISOString(),
  };
  const next: AthleteIQStoreV1 = {
    ...store,
    authSession: session,
    activeAthleteId: athlete.id,
    activeCoachId: null,
  };
  saveStore(next);
  return next;
}

export function loginAsCoach(
  store: AthleteIQStoreV1,
  coach: CoachProfile
): AthleteIQStoreV1 {
  const session: AuthSession = {
    role: 'COACH',
    coachId: coach.id,
    displayName: coach.displayName,
    organization: coach.organization,
    isDemo: Boolean(coach.isDemo),
    loggedInAt: new Date().toISOString(),
  };
  const next: AthleteIQStoreV1 = {
    ...store,
    authSession: session,
    activeCoachId: coach.id,
    activeAthleteId: null,
  };
  saveStore(next);
  return next;
}

export function logoutSession(store: AthleteIQStoreV1): AthleteIQStoreV1 {
  const next: AthleteIQStoreV1 = {
    ...store,
    authSession: null,
    activeAthleteId: null,
    activeCoachId: null,
  };
  saveStore(next);
  return next;
}

export function addAthleteRecord(
  store: AthleteIQStoreV1,
  athlete: AthleteProfile
): AthleteIQStoreV1 {
  const withRecord: AthleteIQStoreV1 = {
    ...store,
    athletes: [athlete, ...store.athletes.filter((a) => a.id !== athlete.id)],
  };
  return loginAsAthlete(withRecord, athlete);
}

export function deleteAthleteRecord(
  store: AthleteIQStoreV1,
  athleteId: string
): AthleteIQStoreV1 {
  if (!hasPermission(store.authSession, 'athlete:profile')) {
    return store;
  }
  const athletes = store.athletes.filter((a) => a.id !== athleteId);
  const assessments = store.assessments.filter((r) => r.athleteId !== athleteId);
  const shortlistedAthleteIds = store.shortlistedAthleteIds.filter((id) => id !== athleteId);
  const trialInvitations = store.trialInvitations.filter((t) => t.athleteId !== athleteId);
  const coachNotes = store.coachNotes.filter((n) => n.athleteId !== athleteId);
  const isDeletingActive = store.activeAthleteId === athleteId;

  const next: AthleteIQStoreV1 = {
    ...store,
    athletes,
    assessments,
    shortlistedAthleteIds,
    trialInvitations,
    coachNotes,
    activeAthleteId: isDeletingActive ? null : store.activeAthleteId,
    authSession: isDeletingActive ? null : store.authSession,
  };
  saveStore(next);
  return next;
}

export function addAssessmentRecord(
  store: AthleteIQStoreV1,
  record: AssessmentRecord
): AthleteIQStoreV1 {
  if (!hasPermission(store.authSession, 'athlete:assessments')) {
    return store;
  }
  const next: AthleteIQStoreV1 = {
    ...store,
    assessments: [record, ...store.assessments],
  };
  saveStore(next);
  return next;
}

export function toggleShortlist(
  store: AthleteIQStoreV1,
  athleteId: string
): AthleteIQStoreV1 {
  if (!hasPermission(store.authSession, 'coach:shortlist')) {
    return store;
  }
  const target = store.athletes.find((a) => a.id === athleteId);
  if (!target || target.sharedWithCoaches !== true) {
    return store;
  }
  const exists = store.shortlistedAthleteIds.includes(athleteId);
  const shortlistedAthleteIds = exists
    ? store.shortlistedAthleteIds.filter((id) => id !== athleteId)
    : [...store.shortlistedAthleteIds, athleteId];
  const next = { ...store, shortlistedAthleteIds };
  saveStore(next);
  return next;
}

export function addTrialInvitation(
  store: AthleteIQStoreV1,
  invite: TrialInvitation
): AthleteIQStoreV1 {
  if (!hasPermission(store.authSession, 'coach:invitations')) {
    return store;
  }
  const target = store.athletes.find((a) => a.id === invite.athleteId);
  if (!target || target.sharedWithCoaches !== true) {
    return store;
  }
  const next = {
    ...store,
    trialInvitations: [invite, ...store.trialInvitations],
  };
  saveStore(next);
  return next;
}

/**
 * Irreversible athlete response to a trial invitation.
 * Only transitions from 'INVITED' -> 'ACCEPTED' or 'REJECTED' in an athlete session.
 */
export function respondToTrialInvitation(
  store: AthleteIQStoreV1,
  inviteId: string,
  decision: 'ACCEPTED' | 'REJECTED'
): AthleteIQStoreV1 {
  if (!hasPermission(store.authSession, 'athlete:dashboard')) {
    return store;
  }
  const now = new Date().toISOString();
  const next: AthleteIQStoreV1 = {
    ...store,
    trialInvitations: store.trialInvitations.map((inv) =>
      inv.id === inviteId && inv.status === 'INVITED'
        ? { ...inv, status: decision, respondedAt: now }
        : inv
    ),
  };
  saveStore(next);
  return next;
}

export function setAthleteCoachSharing(
  store: AthleteIQStoreV1,
  athleteId: string,
  sharedWithCoaches: boolean
): AthleteIQStoreV1 {
  if (!hasPermission(store.authSession, 'athlete:sharing_controls')) {
    return store;
  }
  const next: AthleteIQStoreV1 = {
    ...store,
    athletes: store.athletes.map((a) =>
      a.id === athleteId ? { ...a, sharedWithCoaches } : a
    ),
  };
  saveStore(next);
  return next;
}

export function addCoachRecord(
  store: AthleteIQStoreV1,
  coach: CoachProfile
): AthleteIQStoreV1 {
  const withRecord: AthleteIQStoreV1 = {
    ...store,
    coaches: [coach, ...store.coaches.filter((c) => c.id !== coach.id)],
  };
  return loginAsCoach(withRecord, coach);
}

export function deleteCoachRecord(
  store: AthleteIQStoreV1,
  coachId: string
): AthleteIQStoreV1 {
  if (!hasPermission(store.authSession, 'coach:dashboard')) {
    return store;
  }
  const coaches = store.coaches.filter((c) => c.id !== coachId);
  const isDeletingActive = store.activeCoachId === coachId;
  const next: AthleteIQStoreV1 = {
    ...store,
    coaches,
    activeCoachId: isDeletingActive ? null : store.activeCoachId,
    authSession: isDeletingActive ? null : store.authSession,
  };
  saveStore(next);
  return next;
}

export function addCoachNote(
  store: AthleteIQStoreV1,
  note: CoachNote
): AthleteIQStoreV1 {
  if (!hasPermission(store.authSession, 'coach:notes')) {
    return store;
  }
  const target = store.athletes.find((a) => a.id === note.athleteId);
  if (!target || target.sharedWithCoaches !== true) {
    return store;
  }
  const next: AthleteIQStoreV1 = {
    ...store,
    coachNotes: [note, ...store.coachNotes],
  };
  saveStore(next);
  return next;
}
