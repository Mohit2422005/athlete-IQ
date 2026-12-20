import { describe, expect, it } from 'vitest';
import {
  decodePassportFromLocation,
  decodePassportPayload,
  encodePassportUrl,
} from '../src/services/qrService';
import { AthleteProfile, CategoryScores } from '../src/types/athlete';

const TEST_ATHLETE: AthleteProfile = {
  id: 'DEMO-TN-001',
  displayName: 'Karthik M. (DEMO DATA)',
  ageCategory: 'U16',
  district: 'Salem',
  schoolOrCollege: 'Govt. High School',
  consentGiven: true,
  guardianConsentGiven: true,
  consentTimestamp: '2026-12-17T00:00:00.000Z',
  isPublicPassport: true,
  sharedWithCoaches: false,
  isDemo: true,
  createdAt: '2026-12-17T00:00:00.000Z',
};

const TEST_CATS: CategoryScores = {
  speed: 84,
  lowerBodyPower: 74,
  coreEndurance: 78,
  movementControl: 98,
};

describe('qrService (TEST DATA)', () => {
  it('encodes custom LAN base URL and decodes passport payload from hash cleanly', () => {
    const url = encodePassportUrl(TEST_ATHLETE, 83, TEST_CATS, 'http://10.133.142.172:4180/');
    expect(url.startsWith('http://10.133.142.172:4180/#passport?data=')).toBe(true);

    const hash = url.slice(url.indexOf('#'));
    const decoded = decodePassportFromLocation({ hash, search: '' });
    expect(decoded).not.toBeNull();
    expect(decoded?.id).toBe('DEMO-TN-001');
    expect(decoded?.name).toBe('Karthik M. (DEMO DATA)');
    expect(decoded?.fitnessIndex).toBe(83);
    expect(decoded?.categories.movementControl).toBe(98);

    const rawData = hash.split('data=')[1];
    expect(decodePassportPayload(rawData)?.district).toBe('Salem');
  });
});
