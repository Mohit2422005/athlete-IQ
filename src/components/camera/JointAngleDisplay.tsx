import { motion, useReducedMotion } from 'motion/react';

interface JointAngleDisplayProps {
  label: string;
  angleDeg: number | null;
  stateLabel: string;
  standingMinDeg: number;
  targetBottomDeg: number;
}

export function JointAngleDisplay({
  label,
  angleDeg,
  stateLabel,
  standingMinDeg,
  targetBottomDeg,
}: JointAngleDisplayProps) {
  const reduced = useReducedMotion();
  const span = Math.max(1, standingMinDeg - targetBottomDeg);
  const depthPct =
    angleDeg === null
      ? 0
      : Math.max(0, Math.min(100, Math.round(((standingMinDeg - angleDeg) / span) * 100)));
  const atDepth = angleDeg !== null && angleDeg <= targetBottomDeg;

  return (
    <div
      className="metric-tile white"
      style={{
        gap: 8,
        borderColor: atDepth ? 'rgba(33, 134, 91, 0.55)' : undefined,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span className="metric-label">{label}</span>
        {atDepth && (
          <motion.span
            className="badge badge-green"
            initial={reduced ? false : { scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
          >
            Target Depth
          </motion.span>
        )}
      </div>

      <span className={`metric-value ${atDepth ? 'green' : 'coral'}`}>
        {angleDeg !== null ? `${angleDeg}°` : '—'}
      </span>

      <div className="progress-bar-track" aria-label="Target depth progress">
        <div
          className="progress-bar-fill"
          style={{
            width: `${depthPct}%`,
            background: atDepth ? 'var(--perf-green)' : 'var(--action-coral)',
            transition: reduced ? 'none' : 'width 0.14s linear, background-color 0.18s ease',
          }}
        />
      </div>

      <div
        className="muted"
        style={{
          fontSize: '0.78rem',
          display: 'flex',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <span>
          Phase: <strong>{stateLabel}</strong>
        </span>
        <span>
          Target &le; {targetBottomDeg}&deg; &middot; Return &ge; {standingMinDeg}&deg;
        </span>
      </div>
    </div>
  );
}
