import { describe, expect, it, vi } from 'vitest';
import {
  addAthleteRecord,
  addCoachRecord,
  createInitialStore,
  loginAsAthlete,
  logoutSession,
  respondToTrialInvitation,
} from '../src/services/storageService';

describe('trialInvitation irreversibility & session role exclusivity (TEST DATA)', () => {
  it('allows athlete to accept or reject once and blocks reversing the decision', () => {
    const mem: Record<string, string> = {};
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => mem[k] ?? null,
        setItem: (k: string, v: string) => {
          mem[k] = v;
        },
      },
    });

    const base = loginAsAthlete(createInitialStore(), createInitialStore().athletes[0]);
    const withInvites = {
      ...base,
      trialInvitations: [
        {
          id: 'INV-1',
          athleteId: 'DEMO-TN-001',
          venue: 'District Stadium',
          date: '2027-01-15',
          notes: 'Sprint trial',
          status: 'INVITED' as const,
          createdAt: '2026-12-17T10:00:00.000Z',
        },
        {
          id: 'INV-2',
          athleteId: 'DEMO-TN-001',
          venue: 'District Stadium',
          date: '2027-01-20',
          notes: 'Jump trial',
          status: 'INVITED' as const,
          createdAt: '2026-12-17T10:05:00.000Z',
        },
      ],
    };

    const accepted = respondToTrialInvitation(withInvites, 'INV-1', 'ACCEPTED');
    expect(accepted.trialInvitations[0].status).toBe('ACCEPTED');
    const reversedAttempt = respondToTrialInvitation(accepted, 'INV-1', 'REJECTED');
    expect(reversedAttempt.trialInvitations[0].status).toBe('ACCEPTED');

    const rejected = respondToTrialInvitation(reversedAttempt, 'INV-2', 'REJECTED');
    expect(rejected.trialInvitations[1].status).toBe('REJECTED');
    const reversedAttempt2 = respondToTrialInvitation(rejected, 'INV-2', 'ACCEPTED');
    expect(reversedAttempt2.trialInvitations[1].status).toBe('REJECTED');
  });

  it('enforces mutually exclusive athlete vs coach sessions and logout', () => {
    const mem: Record<string, string> = {};
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => mem[k] ?? null,
        setItem: (k: string, v: string) => {
          mem[k] = v;
        },
      },
    });

    const base = createInitialStore();
    expect(base.authSession).toBeNull();

    const asAthlete = addAthleteRecord(base, {
      id: 'ATH-9001',
      displayName: 'Student A',
      ageCategory: 'U16',
      district: 'Salem',
      schoolOrCollege: 'GHS',
      consentGiven: true,
      guardianConsentGiven: true,
      consentTimestamp: '2026-12-17T10:00:00.000Z',
      isPublicPassport: false,
      sharedWithCoaches: false,
      isDemo: false,
      createdAt: '2026-12-17T10:00:00.000Z',
    });
    expect(asAthlete.authSession?.role).toBe('ATHLETE');
    expect(asAthlete.activeAthleteId).toBe('ATH-9001');
    expect(asAthlete.activeCoachId).toBeNull();

    const asCoach = addCoachRecord(asAthlete, {
      id: 'COA-9001',
      displayName: 'Coach B',
      role: 'COACH',
      district: 'Salem',
      organization: 'Academy',
      sportSpecialty: 'Athletics',
      privacyPledgeAccepted: true,
      createdAt: '2026-12-17T10:05:00.000Z',
    });
    expect(asCoach.authSession?.role).toBe('COACH');
    expect(asCoach.activeCoachId).toBe('COA-9001');
    expect(asCoach.activeAthleteId).toBeNull();

    const loggedOut = logoutSession(asCoach);
    expect(loggedOut.authSession).toBeNull();
    expect(loggedOut.activeCoachId).toBeNull();
    expect(loggedOut.activeAthleteId).toBeNull();
  });
});
