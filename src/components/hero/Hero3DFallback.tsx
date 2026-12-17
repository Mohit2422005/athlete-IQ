interface Hero3DFallbackProps {
  badgeText?: string;
  statusText?: string;
}

export function Hero3DFallback({
  badgeText = '3D ATHLETICS TELEMETRY',
  statusText = 'READY',
}: Hero3DFallbackProps) {
  return (
    <div className="hero-3d-fallback" aria-label="Athletics track visual">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 2 }}>
        <span className="badge badge-neutral">{badgeText}</span>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontWeight: 800,
            fontSize: '0.82rem',
            color: 'var(--perf-green)',
          }}
        >
          {statusText}
        </span>
      </div>

      <svg
        viewBox="0 0 360 190"
        style={{ width: '100%', height: '100%', maxHeight: 200 }}
        aria-hidden="true"
      >
        {/* Curved track lanes */}
        <path
          d="M 20 160 Q 180 75 340 135"
          fill="none"
          stroke="#E8E8E2"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M 20 160 Q 180 75 340 135"
          fill="none"
          stroke="#F15A36"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="10 8"
        />
        <path
          d="M 30 142 Q 180 58 334 118"
          fill="none"
          stroke="#21865B"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Telemetry arc */}
        <circle
          cx="186"
          cy="86"
          r="52"
          fill="none"
          stroke="#21865B"
          strokeWidth="2"
          strokeDasharray="6 6"
          opacity="0.45"
        />
        <circle
          cx="186"
          cy="86"
          r="38"
          fill="none"
          stroke="#F15A36"
          strokeWidth="2"
          opacity="0.4"
        />

        {/* Stylized runner silhouette */}
        <g transform="translate(154, 34)">
          <circle cx="38" cy="14" r="8" fill="#20211E" />
          <path
            d="M 34 24 L 24 52 L 10 74 L 18 78 L 32 58 L 44 74 L 54 70 L 38 48 L 46 30 L 58 38 L 62 31 L 44 22 Z"
            fill="#20211E"
          />
          <path
            d="M 4 50 Q 18 44 28 48"
            fill="none"
            stroke="#F15A36"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
      </svg>

      <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 600, zIndex: 2 }}>
        33 Pose Landmarks · Real-Time Form Check · Offline AI Ready
      </div>
    </div>
  );
}
