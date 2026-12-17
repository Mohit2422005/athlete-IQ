interface Point {
  label: string;
  value: number;
}

interface ProgressChartProps {
  title: string;
  unit: string;
  points: Point[];
  color?: string;
}

export function ProgressChart({
  title,
  unit,
  points,
  color = '#21865B',
}: ProgressChartProps) {
  if (points.length === 0) {
    return (
      <div className="card">
        <h4 className="card-title">{title}</h4>
        <p className="muted" style={{ marginBottom: 0 }}>
          No assessment history yet for this metric.
        </p>
      </div>
    );
  }

  const width = 420;
  const height = 165;
  const padX = 36;
  const padY = 24;
  const values = points.map((p) => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = Math.max(1, maxVal - minVal);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((p.value - minVal) / span) * (height - padY * 2);
    return { x, y, ...p };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');

  return (
    <div className="card">
      <div className="card-header">
        <h4 className="card-title">{title}</h4>
        <span className="badge badge-green">
          Best: {maxVal} {unit}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 170 }}>
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="#E8E8E2"
          strokeWidth="1.5"
        />
        {coords.length > 1 && (
          <polyline fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" points={polyline} />
        )}
        {coords.map((c, idx) => (
          <g key={idx}>
            <circle cx={c.x} cy={c.y} r="5.5" fill={color} stroke="#FFFFFF" strokeWidth="2" />
            <text
              x={c.x}
              y={c.y - 10}
              textAnchor="middle"
              fill="#20211E"
              fontSize="11"
              fontWeight="bold"
            >
              {c.value}
            </text>
            <text
              x={c.x}
              y={height - 5}
              textAnchor="middle"
              fill="#70716B"
              fontSize="10"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
