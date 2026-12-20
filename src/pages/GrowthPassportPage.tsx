import { Share2, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import { QrPassportCard } from '../components/cards/QrPassportCard';
import { StateBanner } from '../components/common/StateBanner';
import { computeCategoryScores, computeOverallFitnessIndex } from '../engine/scoring';
import { recommendSports } from '../engine/sportRecommender';
import {
  decodePassportFromLocation,
  encodePassportUrl,
  generateQrDataUrl,
  PassportSharePayload,
} from '../services/qrService';
import { AssessmentRecord, AthleteProfile } from '../types/athlete';

interface GrowthPassportPageProps {
  activeAthlete: AthleteProfile | null;
  assessments: AssessmentRecord[];
  onTogglePublic: (athleteId: string, isPublic: boolean) => void;
  onToggleCoachSharing: (athleteId: string, shared: boolean) => void;
}

const QR_ORIGIN_STORAGE_KEY = 'athlete_iq_qr_origin_v1';

export function GrowthPassportPage({
  activeAthlete,
  assessments,
  onTogglePublic,
  onToggleCoachSharing,
}: GrowthPassportPageProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string>('');
  const [qrOriginOverride, setQrOriginOverride] = useState<string>(() => {
    try {
      return localStorage.getItem(QR_ORIGIN_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [decodedPreview, setDecodedPreview] = useState<PassportSharePayload | null>(null);

  useEffect(() => {
    setDecodedPreview(decodePassportFromLocation());
  }, []);

  const handleQrOriginChange = (nextOrigin: string) => {
    setQrOriginOverride(nextOrigin);
    try {
      if (nextOrigin.trim()) {
        localStorage.setItem(QR_ORIGIN_STORAGE_KEY, nextOrigin.trim());
      } else {
        localStorage.removeItem(QR_ORIGIN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage failures
    }
  };

  const athleteRecords = activeAthlete
    ? assessments.filter((a) => a.athleteId === activeAthlete.id)
    : [];
  const categories = activeAthlete
    ? computeCategoryScores(activeAthlete.ageCategory, athleteRecords)
    : null;
  const fitnessIndex = categories ? computeOverallFitnessIndex(categories) : null;
  const recs = categories ? recommendSports(categories) : [];

  const personalBests = {
    squatReps: athleteRecords
      .filter((r) => r.testType === 'squat' && r.rawMetrics.validReps !== undefined)
      .reduce<number | null>((best, r) => Math.max(best ?? -1, r.rawMetrics.validReps ?? 0), null),
    situpReps: athleteRecords
      .filter((r) => r.testType === 'situp' && r.rawMetrics.validReps !== undefined)
      .reduce<number | null>((best, r) => Math.max(best ?? -1, r.rawMetrics.validReps ?? 0), null),
    jumpCm: athleteRecords
      .filter((r) => r.testType === 'jump' && r.rawMetrics.jumpHeightCm !== undefined)
      .reduce<number | null>((best, r) => Math.max(best ?? -1, r.rawMetrics.jumpHeightCm ?? 0), null),
    sprintMps: athleteRecords
      .filter((r) => r.testType === 'sprint' && r.rawMetrics.avgSpeedMps !== undefined)
      .reduce<number | null>((best, r) => Math.max(best ?? -1, r.rawMetrics.avgSpeedMps ?? 0), null),
  };

  const achievements: string[] = [];
  if (athleteRecords.length > 0) achievements.push('First AI Assessment');
  if (athleteRecords.some((a) => a.testType === 'squat' && (a.rawMetrics.validReps ?? 0) >= 15)) {
    achievements.push('15+ Squats Verified');
  }
  if (athleteRecords.some((a) => a.integrity.status === 'VERIFIED_SESSION')) {
    achievements.push('Verified Camera Session');
  }
  if (new Set(athleteRecords.map((a) => a.testType)).size === 4) {
    achievements.push('All 4 Fitness Pillars Tested');
  }

  useEffect(() => {
    if (!activeAthlete || !categories || !activeAthlete.isPublicPassport) {
      setQrDataUrl(null);
      setShareUrl('');
      return;
    }
    const url = encodePassportUrl(activeAthlete, fitnessIndex, categories, qrOriginOverride);
    setShareUrl(url);
    generateQrDataUrl(url).then(setQrDataUrl).catch(() => setQrDataUrl(null));
  }, [activeAthlete, fitnessIndex, qrOriginOverride]);

  if (!activeAthlete || !categories) {
    return (
      <StateBanner
        variant="empty"
        title="No active athlete selected"
        message="Select or register an athlete to view their Growth Passport."
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 className="editorial-h1">My Growth Passport</h1>
        <p className="editorial-subtitle">
          Interactive 3D athletic passport with personal bests, milestones, and opt-in QR or coach sharing.
        </p>
      </div>

      {decodedPreview && (
        <div className="card" style={{ borderColor: 'var(--perf-green)' }}>
          <div className="card-header">
            <h3 className="card-title">Scanned QR Passport Preview</h3>
            <span className="badge badge-coral">{decodedPreview.age}</span>
          </div>
          <p style={{ margin: '0 0 6px' }}>
            <strong>{decodedPreview.name}</strong> ({decodedPreview.id}) · {decodedPreview.district} ·{' '}
            {decodedPreview.school}
          </p>
          <p className="muted" style={{ margin: 0 }}>
            Prototype Fitness Index: {decodedPreview.fitnessIndex ?? '—'}
          </p>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Privacy &amp; Sharing Controls</h2>
            <p className="muted" style={{ margin: '4px 0 0' }}>
              Both QR sharing and Coach Discovery are off by default to protect your privacy.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={activeAthlete.isPublicPassport}
                onChange={(e) => onTogglePublic(activeAthlete.id, e.target.checked)}
              />
              <Share2 size={15} /> Enable QR Public Sharing
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={Boolean(activeAthlete.sharedWithCoaches)}
                onChange={(e) => onToggleCoachSharing(activeAthlete.id, e.target.checked)}
              />
              <Shield size={15} /> Share My Profile with Coaches
            </label>
          </div>
        </div>

        <QrPassportCard
          athlete={activeAthlete}
          assessmentCount={athleteRecords.length}
          fitnessIndex={fitnessIndex}
          categories={categories}
          personalBests={personalBests}
          achievements={achievements}
          suggestedSports={recs.map((r) => r.sport)}
          qrDataUrl={qrDataUrl}
          shareUrl={shareUrl}
          qrOriginOverride={qrOriginOverride}
          onChangeQrOrigin={handleQrOriginChange}
        />
      </div>
    </div>
  );
}
