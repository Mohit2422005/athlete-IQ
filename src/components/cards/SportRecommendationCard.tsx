import { motion, useReducedMotion } from 'motion/react';
import { SportRecommendation } from '../../types/coaching';

interface SportRecommendationCardProps {
  recommendation: SportRecommendation;
}

function SportEmblem({ sport }: { sport: string }) {
  const s = sport.toLowerCase();
  if (s.includes('sprint') || s.includes('track') || s.includes('athlet')) {
    return (
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="rgba(241,90,54,0.11)" />
        <path
          d="M9 24C14 23 19 19 27 11M11 27C17 26 22 22 28 15"
          stroke="#F15A36"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="24" cy="11" r="2.6" fill="#21865B" />
      </svg>
    );
  }
  if (s.includes('kabaddi') || s.includes('wrestl') || s.includes('kho')) {
    return (
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="rgba(33,134,91,0.11)" />
        <polygon
          points="18,7 28,18 18,29 8,18"
          stroke="#21865B"
          strokeWidth="2.2"
          fill="rgba(33,134,91,0.08)"
        />
        <circle cx="18" cy="18" r="3.2" fill="#F15A36" />
      </svg>
    );
  }
  if (s.includes('jump') || s.includes('volley') || s.includes('basket')) {
    return (
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill="rgba(33,134,91,0.11)" />
        <path
          d="M10 25C13 13 23 13 26 25"
          stroke="#21865B"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="18" cy="11" r="3.5" stroke="#F15A36" strokeWidth="2.2" />
      </svg>
    );
  }
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="rgba(169,103,18,0.12)" />
      <circle cx="18" cy="18" r="9" stroke="#A96712" strokeWidth="2.2" />
      <path d="M13 18H23M18 13V23" stroke="#21865B" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function SportRecommendationCard({ recommendation }: SportRecommendationCardProps) {
  const reduced = useReducedMotion();
  const pct = Math.min(100, Math.max(0, recommendation.matchScore));

  return (
    <motion.div
      className="metric-tile white sport-rec-card"
      style={{ gap: 8 }}
      whileHover={reduced ? undefined : { y: -2 }}
      transition={{ duration: 0.18 }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <SportEmblem sport={recommendation.sport} />
          <strong style={{ fontSize: '0.96rem', color: 'var(--text-primary)' }}>
            {recommendation.sport}
          </strong>
        </div>
        <span className="badge badge-green">{recommendation.matchScore}% match</span>
      </div>
      <div className="progress-bar-track" aria-hidden="true">
        <motion.div
          className="progress-bar-fill"
          initial={reduced ? { width: `${pct}%` } : { width: '0%' }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: reduced ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <ul style={{ margin: '4px 0', paddingLeft: 18, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
        {recommendation.reasons.map((reason, idx) => (
          <li key={idx}>{reason}</li>
        ))}
      </ul>
      <span className="muted" style={{ fontSize: '0.75rem' }}>
        {recommendation.disclaimer}
      </span>
    </motion.div>
  );
}
