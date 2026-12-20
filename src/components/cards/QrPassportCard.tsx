import { Award, Check, Copy, Medal, QrCode, Shield, ShieldCheck } from 'lucide-react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { MouseEvent, useEffect, useState } from 'react';
import { AthleteProfile, CategoryScores, RawAssessmentMetrics } from '../../types/athlete';
import { AnimatedCounter, AnimatedProgressRing } from '../charts/AnimatedMetrics';

interface QrPassportCardProps {
  athlete: AthleteProfile;
  assessmentCount: number;
  fitnessIndex: number | null;
  categories: CategoryScores;
  personalBests: {
    squatReps: number | null;
    situpReps: number | null;
    jumpCm: number | null;
    sprintMps: number | null;
    latestRaw?: Partial<Record<'squat' | 'situp' | 'jump' | 'sprint', RawAssessmentMetrics>>;
  };
  achievements: string[];
  suggestedSports: string[];
  qrDataUrl: string | null;
  shareUrl: string;
  qrOriginOverride: string;
  onChangeQrOrigin: (nextOrigin: string) => void;
}

export function QrPassportCard({
  athlete,
  assessmentCount,
  fitnessIndex,
  categories,
  personalBests,
  achievements,
  suggestedSports,
  qrDataUrl,
  shareUrl,
  qrOriginOverride,
  onChangeQrOrigin,
}: QrPassportCardProps) {
  const isLocalhostShare =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
    !qrOriginOverride.trim();
  const reduced = useReducedMotion();
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [copied, setCopied] = useState(false);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(35);

  const rotateX = useSpring(rotateXRaw, { stiffness: 220, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 220, damping: 24 });
  const sheenBackground = useMotionTemplate`radial-gradient(circle at ${sheenX}% ${sheenY}%, rgba(241, 90, 54, 0.14), rgba(33, 134, 91, 0.06) 45%, transparent 72%)`;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: none), (pointer: coarse)');
    setIsTouchDevice(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsTouchDevice(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const tiltEnabled = !reduced && !isTouchDevice;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!tiltEnabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    rotateYRaw.set((px - 0.5) * 11);
    rotateXRaw.set((0.5 - py) * 9);
    sheenX.set(Math.round(px * 100));
    sheenY.set(Math.round(py * 100));
  };

  const handleMouseLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    sheenX.set(50);
    sheenY.set(35);
  };

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const pillarRows = [
    { label: 'Movement', val: categories.movementControl, tone: 'var(--perf-green)' },
    { label: 'Core', val: categories.coreEndurance, tone: 'var(--warn-amber)' },
    { label: 'Power', val: categories.lowerBodyPower, tone: 'var(--perf-green)' },
    { label: 'Speed', val: categories.speed, tone: 'var(--action-coral)' },
  ];

  return (
    <div className="passport-grid">
      {/* Interactive 3D Player Passport Card */}
      <div
        className="passport-tilt-stage"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <motion.div
          className="passport-3d-card"
          style={
            tiltEnabled
              ? {
                  rotateX,
                  rotateY,
                  transformStyle: 'preserve-3d',
                }
              : undefined
          }
          whileTap={reduced ? undefined : { scale: 0.99 }}
          transition={{ duration: 0.16 }}
        >
          {!reduced && (
            <motion.div
              className="passport-sheen"
              style={{ background: sheenBackground }}
              aria-hidden="true"
            />
          )}

          <div className="passport-card-inner">
            {/* Header Identity */}
            <div className="passport-card-head">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="badge badge-coral">{athlete.ageCategory}</span>
                  <span className={`badge ${athlete.isPublicPassport ? 'badge-green' : 'badge-neutral'}`}>
                    {athlete.isPublicPassport ? 'QR PUBLIC' : 'PRIVATE'}
                  </span>
                  {athlete.isDemo && <span className="badge badge-demo">DEMO DATA</span>}
                </div>
                <h3 className="passport-athlete-name">{athlete.displayName}</h3>
                <div className="muted" style={{ fontSize: '0.84rem' }}>
                  <ShieldCheck size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  {athlete.id} &middot; {athlete.district} &middot; {athlete.schoolOrCollege}
                </div>
              </div>

              <AnimatedProgressRing
                value={fitnessIndex}
                size={96}
                strokeWidth={8}
                tone="green"
                sublabel="INDEX"
              />
            </div>

            {/* 4-Pillar Score Chips */}
            <div className="passport-pillar-grid">
              {pillarRows.map((p) => (
                <div key={p.label} className="passport-pillar-chip">
                  <span className="metric-label" style={{ fontSize: '0.68rem' }}>
                    {p.label}
                  </span>
                  <strong
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '1.05rem',
                      color: p.val === null ? 'var(--text-secondary)' : p.tone,
                    }}
                  >
                    {p.val === null ? '—' : <AnimatedCounter value={p.val} suffix="/100" />}
                  </strong>
                </div>
              ))}
            </div>

            {/* Personal Bests */}
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  marginBottom: 8,
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--text-secondary)',
                }}
              >
                <Medal size={14} color="var(--action-coral)" /> Personal Bests ({assessmentCount}{' '}
                Tests)
              </div>
              <div className="passport-pb-grid">
                <div className="passport-pb-item">
                  <span className="muted" style={{ fontSize: '0.74rem' }}>Squats</span>
                  <strong>{personalBests.squatReps !== null ? `${personalBests.squatReps} reps` : 'Not tested'}</strong>
                </div>
                <div className="passport-pb-item">
                  <span className="muted" style={{ fontSize: '0.74rem' }}>Sit-ups</span>
                  <strong>{personalBests.situpReps !== null ? `${personalBests.situpReps} reps` : 'Not tested'}</strong>
                </div>
                <div className="passport-pb-item">
                  <span className="muted" style={{ fontSize: '0.74rem' }}>Vertical Jump</span>
                  <strong>{personalBests.jumpCm !== null ? `${personalBests.jumpCm} cm` : 'Not tested'}</strong>
                </div>
                <div className="passport-pb-item">
                  <span className="muted" style={{ fontSize: '0.74rem' }}>Short Sprint</span>
                  <strong>{personalBests.sprintMps !== null ? `${personalBests.sprintMps} m/s` : 'Not tested'}</strong>
                </div>
              </div>
            </div>

            {/* Achievements + Suggested Sports */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                {achievements.length > 0 ? (
                  achievements.map((badge) => (
                    <span key={badge} className="badge badge-green">
                      <Award size={12} /> {badge}
                    </span>
                  ))
                ) : (
                  <span className="muted" style={{ fontSize: '0.8rem' }}>
                    Complete assessments to unlock Growth Passport milestones.
                  </span>
                )}
              </div>
              <span className="muted" style={{ fontSize: '0.8rem' }}>
                <strong>Suggested Sports:</strong>{' '}
                {suggestedSports.length > 0 ? suggestedSports.join(', ') : 'Complete tests first'}
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* QR Sharing Panel */}
      <div
        className="metric-tile white"
        style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 12 }}
      >
        {athlete.isPublicPassport && qrDataUrl ? (
          <>
            <motion.img
              src={qrDataUrl}
              alt="Athlete Growth Passport QR Code"
              initial={reduced ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: reduced ? 0 : 0.28 }}
              style={{
                width: 184,
                height: 184,
                borderRadius: 12,
                border: '1px solid var(--border-soft)',
                padding: 6,
                background: '#FFFFFF',
              }}
            />
            <span className="badge badge-green">
              <Shield size={12} /> Shareable QR Active
            </span>
            <span className="muted" style={{ fontSize: '0.74rem', wordBreak: 'break-all' }}>
              {shareUrl}
            </span>
            <button type="button" className="btn btn-sm" onClick={handleCopyShareUrl}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Link Copied' : 'Copy Passport Link'}
            </button>

            <div className="field" style={{ width: '100%', textAlign: 'left', marginTop: 4 }}>
              <label htmlFor="qr-host-origin" style={{ fontSize: '0.76rem' }}>
                Mobile Scan Host URL (same Wi-Fi LAN IP or live domain)
              </label>
              <input
                id="qr-host-origin"
                className="input"
                style={{ minHeight: 34, fontSize: '0.8rem', padding: '6px 10px' }}
                placeholder={typeof window !== 'undefined' ? window.location.origin : 'http://192.168.1.10:4180'}
                value={qrOriginOverride}
                onChange={(e) => onChangeQrOrigin(e.target.value)}
              />
            </div>

            {isLocalhostShare && (
              <div className="alert alert-warning" style={{ fontSize: '0.76rem', textAlign: 'left' }}>
                <span>
                  Phones cannot open <code>localhost</code> links. Enter your laptop&apos;s Wi-Fi URL above (for example <code>http://&lt;your-ip&gt;:4180</code>) or open the site via your LAN IP before scanning.
                </span>
              </div>
            )}
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <QrCode size={46} color="var(--text-secondary)" />
            <strong style={{ fontSize: '0.95rem' }}>QR Passport is Private</strong>
            <span className="muted" style={{ fontSize: '0.84rem' }}>
              Toggle &ldquo;Enable QR Public Sharing&rdquo; above to generate a portable scannable QR passport link.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
