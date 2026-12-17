import { motion, useReducedMotion } from 'motion/react';
import { useId, useState } from 'react';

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
  const reduced = useReducedMotion();
  const areaGradId = useId();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="card">
        <div className="card-header">
          <h4 className="card-title">{title}</h4>
          <span className="badge badge-neutral">No Data</span>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>
          No assessment history yet for this metric. Complete a test to plot your trend.
        </p>
      </div>
    );
  }

  const width = 440;
  const height = 185;
  const padX = 40;
  const padTop = 32;
  const padBottom = 26;
  const values = points.map((p) => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const latestVal = values[values.length - 1];
  const span = Math.max(1, maxVal - minVal);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y =
      height -
      padBottom -
      ((p.value - minVal) / span) * (height - padTop - padBottom);
    return { x, y, ...p };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padBottom).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padBottom).toFixed(1)} Z`
      : '';

  const baselineY = height - padBottom;
  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;
  const prevValue = hoveredIdx !== null && hoveredIdx > 0 ? coords[hoveredIdx - 1].value : null;
  const delta =
    activePoint && prevValue !== null
      ? Number((activePoint.value - prevValue).toFixed(2))
      : null;

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h4 className="card-title">{title}</h4>
          <span className="muted" style={{ fontSize: '0.78rem' }}>
            {points.length} session(s) · Latest: {latestVal} {unit}
          </span>
        </div>
        <span className="badge badge-green">
          Best: {maxVal} {unit}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 185, overflow: 'visible' }}
        role="img"
        aria-label={`${title} chart with ${points.length} recorded session(s). Best ${maxVal} ${unit}.`}
      >
        <defs>
          <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.20" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal grid guide lines */}
        {[0, 0.5, 1].map((ratio) => {
          const gy = padTop + ratio * (baselineY - padTop);
          return (
            <line
              key={ratio}
              x1={padX - 6}
              y1={gy}
              x2={width - padX + 6}
              y2={gy}
              stroke="#E8E8E2"
              strokeWidth={ratio === 1 ? '1.5' : '1'}
              strokeDasharray={ratio === 1 ? undefined : '4 4'}
            />
          );
        })}

        {/* Area fill */}
        {areaPath && (
          <motion.path
            key={`area-${title}-${points.length}`}
            d={areaPath}
            fill={`url(#${areaGradId})`}
            initial={reduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduced ? 0 : 0.6 }}
          />
        )}

        {/* Animated trend path */}
        {coords.length > 1 && (
          <motion.path
            key={`line-${title}-${points.length}-${latestVal}`}
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reduced ? 0 : 0.85, ease: [0.22, 1, 0.36, 1] }}
          />
        )}

        {/* Active vertical hairline */}
        {activePoint && (
          <line
            x1={activePoint.x}
            y1={padTop - 6}
            x2={activePoint.x}
            y2={baselineY}
            stroke={color}
            strokeWidth="1.2"
            strokeDasharray="3 3"
            opacity="0.55"
          />
        )}

        {/* Data points with accessible hover/focus hit targets */}
        {coords.map((c, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={`${c.label}-${idx}`}
              style={{ cursor: 'pointer', outline: 'none' }}
              tabIndex={0}
              role="button"
              aria-label={`${c.label}: ${c.value} ${unit}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx((curr) => (curr === idx ? null : curr))}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx((curr) => (curr === idx ? null : curr))}
            >
              <circle cx={c.x} cy={c.y} r="15" fill="transparent" />
              <motion.circle
                cx={c.x}
                cy={c.y}
                r={isHovered ? 7.5 : 5.5}
                fill={color}
                stroke="#FFFFFF"
                strokeWidth="2.2"
                initial={reduced ? { scale: 1 } : { scale: 0 }}
                animate={{ scale: 1 }}
                transition={{
                  duration: reduced ? 0 : 0.25,
                  delay: reduced ? 0 : Math.min(0.45, idx * 0.08),
                }}
              />
              <text
                x={c.x}
                y={c.y - 11}
                textAnchor="middle"
                fill="#20211E"
                fontSize="11"
                fontWeight="bold"
              >
                {c.value}
              </text>
              <text
                x={c.x}
                y={height - 6}
                textAnchor="middle"
                fill="#70716B"
                fontSize="10"
              >
                {c.label}
              </text>
            </g>
          );
        })}

        {/* Hover / focus tooltip */}
        {activePoint && (
          <g
            transform={`translate(${Math.min(width - 134, Math.max(8, activePoint.x - 62))}, 4)`}
            pointerEvents="none"
          >
            <rect
              x="0"
              y="0"
              width="124"
              height="24"
              rx="6"
              fill="#20211E"
              opacity="0.93"
            />
            <text
              x="62"
              y="15.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10.5"
              fontWeight="700"
            >
              {activePoint.label}: {activePoint.value} {unit}
              {delta !== null ? ` (${delta >= 0 ? `+${delta}` : delta})` : ''}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
