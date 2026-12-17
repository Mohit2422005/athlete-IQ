import { Share2, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import { QrPassportCard } from '../components/cards/QrPassportCard';
import { StateBanner } from '../components/common/StateBanner';
import { computeCategoryScores, computeOverallFitnessIndex } from '../engine/scoring';
import { recommendSports } from '../engine/sportRecommender';
import {
  decodePassportPayload,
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

export function GrowthPassportPage({
  activeAthlete,
  assessments,
  onTogglePublic,
  onToggleCoachSharing,
}: GrowthPassportPageProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string>('');
  const [decodedPreview, setDecodedPreview] = useState<PassportSharePayload | null>(null);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes('data=')) {
      const dataPart = hash.split('data=')[1];
      setDecodedPreview(decodePassportPayload(dataPart));
    }
  }, []);

  const athleteRecords = activeAthlete
    ? assessments.filter((a) => a.athleteId === activeAthlete.id)
    : [];
  const categories = activeAthlete
    ? computeCategoryScores(activeAthlete.ageCategory, athleteRecords)
    : null;
  const fitnessIndex = categories ? computeOverallFitnessIndex(categories) : null;
  const recs = categories ? recommendSports(categories) : [];

  useEffect(() => {
    if (!activeAthlete || !categories || !activeAthlete.isPublicPassport) {
      setQrDataUrl(null);
      setShareUrl('');
      return;
    }
    const url = encodePassportUrl(activeAthlete, fitnessIndex, categories);
    setShareUrl(url);
    generateQrDataUrl(url).then(setQrDataUrl).catch(() => setQrDataUrl(null));
  }, [activeAthlete, fitnessIndex]);

  if (!activeAthlete) {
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
          Your portable athletic record with personal bests, assessments, and opt-in QR or coach sharing.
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
          suggestedSports={recs.map((r) => r.sport)}
          qrDataUrl={qrDataUrl}
          shareUrl={shareUrl}
        />
      </div>
    </div>
  );
}
