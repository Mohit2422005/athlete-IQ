import { animate, motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';
import { CategoryScores, RawAssessmentMetrics } from '../../types/athlete';

export type MetricTone = 'green' | 'coral' | 'amber' | 'neutral';

const TONE_HEX: Record<MetricTone, string> = {
  green: '#21865B',
  coral: '#F15A36',
  amber: '#A96712',
  neutral: '#70716B',
};

interface AnimatedCounterProps {
  value: number | null;
  decimals?: number;
  suffix?: string;
  fallback?: string;
  duration?: number;
}

export function AnimatedCounter({
  value,
  decimals = 0,
  suffix = '',
  fallback = '—',
  duration = 0.7,
}: AnimatedCounterProps) {
  const reduced = useReducedMotion();
  const prevValueRef = useRef<number>(0);
  const [displayValue, setDisplayValue] = useState<number>(value ?? 0);

  useEffect(() => {
    if (value === null || Number.isNaN(value)) {
      prevValueRef.current = 0;
      return;
    }

    if (reduced) {
      prevValueRef.current = value;
      setDisplayValue(value);
      return;
    }

    const from = prevValueRef.current;
    const controls = animate(from, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplayValue(latest);
      },
      onComplete: () => {
        prevValueRef.current = value;
        setDisplayValue(value);
      },
    });

    return () => {
      controls.stop();
      prevValueRef.current = value;
    };
  }, [value, duration, reduced]);

  if (value === null || Number.isNaN(value)) {
    return <span>{fallback}</span>;
  }

  const formatted =
    decimals > 0 ? displayValue.toFixed(decimals) : Math.round(displayValue).toString();

  return (
    <span>
      {formatted}
      {suffix}
    </span>
  );
}

interface AnimatedProgressRingProps {
  value: number | null;
  max?: number;
  size?: number;
  strokeWidth?: number;
  tone?: MetricTone;
  centerLabel?: string;
  sublabel?: string;
}

export function AnimatedProgressRing({
  value,
  max = 100,
  size = 112,
  strokeWidth = 9,
  tone = 'green',
  centerLabel,
  sublabel,
}: AnimatedProgressRingProps) {
  const reduced = useReducedMotion();
  const gradId = useId();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPct =
    value === null || Number.isNaN(value) ? 0 : Math.min(1, Math.max(0, value / max));
  const targetOffset = circumference * (1 - clampedPct);
  const strokeColor = TONE_HEX[tone];

  return (
    <div
      className="progress-ring-wrap"
      style={{ width: size, height: size }}
      role="img"
      aria-label={
        value === null
          ? `${sublabel ?? 'Metric'}: unavailable`
          : `${sublabel ?? 'Metric'}: ${Math.round(value)} out of ${max}`
      }
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="1" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.72" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E8E8E2"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          initial={reduced ? { strokeDashoffset: targetOffset } : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: reduced ? 0 : 0.85, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="progress-ring-center">
        <span
          className="progress-ring-value"
          style={{ color: value === null ? 'var(--text-secondary)' : strokeColor }}
        >
          {centerLabel ?? <AnimatedCounter value={value} fallback="—" />}
        </span>
        {sublabel && <span className="progress-ring-sub">{sublabel}</span>}
      </div>
    </div>
  );
}

interface CategoryBreakdownChartProps {
  categories: CategoryScores;
  latestRaw: Partial<Record<'squat' | 'situp' | 'jump' | 'sprint', RawAssessmentMetrics>>;
}

interface CategoryDescriptor {
  key: keyof CategoryScores;
  label: string;
  testType: 'squat' | 'situp' | 'jump' | 'sprint';
  tone: MetricTone;
  benchmarkNote: string;
  formatRaw: (raw?: RawAssessmentMetrics) => string;
}

const CATEGORY_ITEMS: CategoryDescriptor[] = [
  {
    key: 'movementControl',
    label: 'Movement Control',
    testType: 'squat',
    tone: 'green',
    benchmarkNote: 'Full-depth squats weighted by form control',
    formatRaw: (raw) =>
      raw?.validReps !== undefined
        ? `${raw.validReps} valid / ${raw.invalidReps ?? 0} invalid reps`
        : 'Not tested yet',
  },
  {
    key: 'coreEndurance',
    label: 'Core Endurance',
    testType: 'situp',
    tone: 'amber',
    benchmarkNote: 'Verified torso-lift sit-ups vs provisional age target',
    formatRaw: (raw) =>
      raw?.validReps !== undefined
        ? `${raw.validReps} valid / ${raw.invalidReps ?? 0} invalid reps`
        : 'Not tested yet',
  },
  {
    key: 'lowerBodyPower',
    label: 'Lower-Body Power',
    testType: 'jump',
    tone: 'green',
    benchmarkNote: 'Vertical jump estimate from video flight time',
    formatRaw: (raw) =>
      raw?.jumpHeightCm !== undefined
        ? `${raw.jumpHeightCm} cm (${raw.flightTimeMs ?? '—'} ms)`
        : 'Not tested yet',
  },
  {
    key: 'speed',
    label: 'Speed',
    testType: 'sprint',
    tone: 'coral',
    benchmarkNote: 'Short-course sprint velocity over measured track',
    formatRaw: (raw) =>
      raw?.avgSpeedMps !== undefined
        ? `${raw.avgSpeedMps} m/s (${raw.sprintDistanceM ?? '—'} m)`
        : 'Not tested yet',
  },
];

export function CategoryBreakdownChart({ categories, latestRaw }: CategoryBreakdownChartProps) {
  const reduced = useReducedMotion();
  const [activeKey, setActiveKey] = useState<keyof CategoryScores | null>(null);

  return (
    <div className="category-chart-list">
      {CATEGORY_ITEMS.map((item, index) => {
        const score = categories[item.key];
        const pct = score === null ? 0 : Math.min(100, Math.max(0, score));
        const rawText = item.formatRaw(latestRaw[item.testType]);
        const fillColor = TONE_HEX[item.tone];
        const isActive = activeKey === item.key;

        return (
          <div
            key={item.key}
            className={`category-bar-row ${isActive ? 'active' : ''}`}
            tabIndex={0}
            role="group"
            aria-label={`${item.label}: ${score === null ? 'Insufficient data' : `${score} out of 100`}, ${rawText}`}
            onMouseEnter={() => setActiveKey(item.key)}
            onMouseLeave={() => setActiveKey((curr) => (curr === item.key ? null : curr))}
            onFocus={() => setActiveKey(item.key)}
            onBlur={() => setActiveKey((curr) => (curr === item.key ? null : curr))}
          >
            <div className="category-bar-head">
              <div>
                <strong style={{ fontSize: '0.92rem' }}>{item.label}</strong>
                <span className="muted" style={{ fontSize: '0.78rem', display: 'block' }}>
                  Raw: {rawText}
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                {score === null ? (
                  <span className="badge badge-neutral">INSUFFICIENT DATA</span>
                ) : (
                  <span className="category-bar-score" style={{ color: fillColor }}>
                    <AnimatedCounter value={score} suffix="/100" />
                  </span>
                )}
              </div>
            </div>

            <div className="category-bar-track" aria-hidden="true">
              <motion.div
                className="category-bar-fill"
                style={{ backgroundColor: score === null ? '#D5D5CD' : fillColor }}
                initial={reduced ? { width: `${pct}%` } : { width: '0%' }}
                animate={{ width: `${pct}%` }}
                transition={{
                  duration: reduced ? 0 : 0.72,
                  delay: reduced ? 0 : index * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            </div>

            {isActive && (
              <motion.div
                initial={reduced ? false : { opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                className="category-bar-tooltip"
              >
                {item.benchmarkNote} ·{' '}
                <strong>{score === null ? 'Complete this test to score' : `${score}/100 provisional`}</strong>
              </motion.div>
            )}
          </div>
        );
      })}
    </div>
  );
}
