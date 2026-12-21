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
  categories: CategoryScores,
  baseUrlOverride?: string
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
  const defaultOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://athlete-iq.local';
  const hasOverride = Boolean(baseUrlOverride?.trim());
  const rawOrigin = hasOverride ? baseUrlOverride!.trim() : defaultOrigin;
  const normalizedOrigin = rawOrigin.replace(/\/+$/, '');
  const basePath = hasOverride
    ? '/'
    : (import.meta.env.BASE_URL ?? '/').replace(/\/?$/, '/');
  return `${normalizedOrigin}${basePath}#passport?data=${encodeURIComponent(encoded)}`;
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

export function decodePassportFromLocation(loc?: {
  hash?: string;
  search?: string;
}): PassportSharePayload | null {
  const hash = loc?.hash ?? (typeof window !== 'undefined' ? window.location.hash : '');
  const search = loc?.search ?? (typeof window !== 'undefined' ? window.location.search : '');

  for (const part of [hash, search]) {
    if (!part) continue;
    const match = part.match(/data=([^&]+)/);
    if (match?.[1]) {
      const decoded = decodePassportPayload(match[1]);
      if (decoded) return decoded;
    }
  }
  return null;
}

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 240,
    margin: 2,
    color: {
      dark: '#20211E',
      light: '#FFFFFF',
    },
  });
}
