import { SportRecommendation } from '../../types/coaching';

interface SportRecommendationCardProps {
  recommendation: SportRecommendation;
}

export function SportRecommendationCard({ recommendation }: SportRecommendationCardProps) {
  return (
    <div className="metric-tile white" style={{ gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <strong style={{ fontSize: '0.96rem', color: 'var(--text-primary)' }}>
          {recommendation.sport}
        </strong>
        <span className="badge badge-green">{recommendation.matchScore}% match</span>
      </div>
      <div className="progress-bar-track" aria-hidden="true">
        <div
          className="progress-bar-fill"
          style={{ width: `${Math.min(100, Math.max(0, recommendation.matchScore))}%` }}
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
    </div>
  );
}
