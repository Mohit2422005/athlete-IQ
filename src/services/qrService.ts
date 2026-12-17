import QRCode from 'qrcode';
import { AthleteProfile, CategoryScores } from '../types/athlete';

export interface PassportSharePayload {
  v: 1;
  id: string;
  name: string;
  age: string;
  district: string;
  school: string;
  fitnessIndex: number | null;
  categories: CategoryScores;
  demo: boolean;
}

export function encodePassportUrl(
  athlete: AthleteProfile,
  fitnessIndex: number | null,
  categories: CategoryScores
): string {
  const payload: PassportSharePayload = {
    v: 1,
    id: athlete.id,
    name: athlete.displayName,
    age: athlete.ageCategory,
    district: athlete.district,
    school: athlete.schoolOrCollege,
    fitnessIndex,
    categories,
    demo: athlete.isDemo,
  };
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://athlete-iq.local';
  return `${origin}/#passport?data=${encodeURIComponent(encoded)}`;
}

export function decodePassportPayload(encoded: string): PassportSharePayload | null {
  try {
    const json = decodeURIComponent(escape(atob(decodeURIComponent(encoded))));
    const parsed = JSON.parse(json) as PassportSharePayload;
    if (parsed && parsed.v === 1 && parsed.id) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 240,
    margin: 2,
    color: {
      dark: '#070d1a',
      light: '#f8fafc',
    },
  });
}
