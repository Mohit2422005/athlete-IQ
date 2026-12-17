import { AnimatedCounter, MetricTone } from '../charts/AnimatedMetrics';

interface MetricCardProps {
  label: string;
  value: string | number;
  numericValue?: number | null;
  decimals?: number;
  suffix?: string;
  subtext?: string;
  tone?: 'default' | 'green' | 'red' | 'coral' | 'amber';
  whiteBg?: boolean;
}

export function MetricCard({
  label,
  value,
  numericValue,
  decimals = 0,
  suffix = '',
  subtext,
  tone = 'default',
  whiteBg = false,
}: MetricCardProps) {
  const toneClass = tone === 'default' ? '' : tone;
  return (
    <div className={`metric-tile ${whiteBg ? 'white' : ''}`}>
      <span className="metric-label">{label}</span>
      <span className={`metric-value ${toneClass}`}>
        {numericValue !== undefined ? (
          <AnimatedCounter value={numericValue} decimals={decimals} suffix={suffix} fallback="—" />
        ) : (
          value
        )}
      </span>
      {subtext && <span className="muted">{subtext}</span>}
    </div>
  );
}

export type { MetricTone };
