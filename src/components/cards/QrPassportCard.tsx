import { QrCode } from 'lucide-react';
import { AthleteProfile } from '../../types/athlete';

interface QrPassportCardProps {
  athlete: AthleteProfile;
  assessmentCount: number;
  suggestedSports: string[];
  qrDataUrl: string | null;
  shareUrl: string;
}

export function QrPassportCard({
  athlete,
  assessmentCount,
  suggestedSports,
  qrDataUrl,
  shareUrl,
}: QrPassportCardProps) {
  return (
    <div className="grid-2">
      <div className="metric-tile" style={{ gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '1.15rem' }}>{athlete.displayName}</strong>
          <span className="badge badge-coral">{athlete.ageCategory}</span>
          {athlete.isDemo && <span className="badge badge-demo">DEMO DATA</span>}
        </div>
        <span className="muted">Athlete ID: {athlete.id}</span>
        <span className="muted">District: {athlete.district}</span>
        <span className="muted">Institution: {athlete.schoolOrCollege}</span>
        <span className="muted">Completed Assessments: {assessmentCount}</span>
        <span className="muted">
          Suggested Sports: {suggestedSports.length > 0 ? suggestedSports.join(', ') : 'Complete tests first'}
        </span>
      </div>

      <div
        className="metric-tile white"
        style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 10 }}
      >
        {athlete.isPublicPassport && qrDataUrl ? (
          <>
            <img
              src={qrDataUrl}
              alt="Athlete Growth Passport QR Code"
              style={{
                width: 180,
                height: 180,
                borderRadius: 10,
                border: '1px solid var(--border-soft)',
              }}
            />
            <span className="muted" style={{ fontSize: '0.76rem', wordBreak: 'break-all' }}>
              {shareUrl}
            </span>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <QrCode size={42} color="var(--text-secondary)" />
            <span className="muted">
              Passport is currently <strong>Private</strong>. Toggle &ldquo;Enable QR Public Sharing&rdquo; to generate a shareable QR code.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
