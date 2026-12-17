interface MetricCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  tone?: 'default' | 'green' | 'red' | 'coral' | 'amber';
  whiteBg?: boolean;
}

export function MetricCard({
  label,
  value,
  subtext,
  tone = 'default',
  whiteBg = false,
}: MetricCardProps) {
  const toneClass = tone === 'default' ? '' : tone;
  return (
    <div className={`metric-tile ${whiteBg ? 'white' : ''}`}>
      <span className="metric-label">{label}</span>
      <span className={`metric-value ${toneClass}`}>{value}</span>
      {subtext && <span className="muted">{subtext}</span>}
    </div>
  );
}
