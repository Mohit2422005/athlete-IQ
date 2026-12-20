import { CheckCircle2, ChevronDown, Circle, Clock, Moon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { TrainingDayPlan } from '../../types/coaching';

interface TrainingRoadmapCardProps {
  dayPlan: TrainingDayPlan;
  completed: boolean;
  onToggleComplete: (day: number) => void;
}

function DayIllustration({ focus }: { focus: string }) {
  const f = focus.toLowerCase();
  if (f.includes('rest') || f.includes('recovery') || f.includes('mobility')) {
    return (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="rgba(112, 113, 107, 0.12)" />
        <path
          d="M19 9.5A6.5 6.5 0 1 0 22.5 21A5.5 5.5 0 0 1 19 9.5Z"
          stroke="#70716B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (f.includes('speed') || f.includes('sprint') || f.includes('power') || f.includes('jump')) {
    return (
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="rgba(241, 90, 54, 0.12)" />
        <path d="M8 21L15 11L19 16L24 10" stroke="#F15A36" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="rgba(33, 134, 91, 0.12)" />
      <circle cx="16" cy="16" r="7" stroke="#21865B" strokeWidth="2" />
      <path d="M12.5 16L15 18.5L20 13.5" stroke="#21865B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TrainingRoadmapCard({
  dayPlan,
  completed,
  onToggleComplete,
}: TrainingRoadmapCardProps) {
  const reduced = useReducedMotion();
  const [expanded, setExpanded] = useState(dayPlan.day === 1);
  const isRestDay =
    dayPlan.focus.toLowerCase().includes('rest') ||
    dayPlan.focus.toLowerCase().includes('recovery');

  return (
    <motion.div
      className="roadmap-day-card"
      style={{
        borderColor: completed
          ? 'rgba(33, 134, 91, 0.45)'
          : isRestDay
            ? 'var(--border-soft)'
            : undefined,
        background: completed
          ? 'rgba(33, 134, 91, 0.04)'
          : 'var(--bg-card)',
      }}
      initial={reduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.25, delay: reduced ? 0 : dayPlan.day * 0.04 }}
    >
      <div className="roadmap-day-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <DayIllustration focus={dayPlan.focus} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '1rem' }}>Day {dayPlan.day}</strong>
              <span className={`badge ${isRestDay ? 'badge-neutral' : 'badge-coral'}`}>
                {isRestDay && <Moon size={11} />}
                {dayPlan.focus}
              </span>
              <span className={`badge ${completed ? 'badge-green' : isRestDay ? 'badge-neutral' : 'badge-amber'}`}>
                {completed ? 'Completed' : isRestDay ? 'Rest / Active Recovery' : 'Pending'}
              </span>
            </div>
            <span className="muted" style={{ fontSize: '0.8rem' }}>
              {dayPlan.exercises.length} drill{dayPlan.exercises.length === 1 ? '' : 's'} &middot;{' '}
              {dayPlan.notes}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${completed ? 'btn-green' : ''}`}
            aria-pressed={completed}
            onClick={() => onToggleComplete(dayPlan.day)}
          >
            {completed ? <CheckCircle2 size={14} /> : <Circle size={14} />}
            {completed ? 'Done' : 'Mark Done'}
          </button>

          <button
            type="button"
            className="btn btn-sm"
            aria-expanded={expanded}
            onClick={() => setExpanded((e) => !e)}
          >
            {expanded ? 'Hide Drills' : 'Details'}
            <motion.span
              animate={{ rotate: expanded ? 180 : 0 }}
              transition={{ duration: reduced ? 0 : 0.18 }}
              style={{ display: 'inline-flex' }}
            >
              <ChevronDown size={14} />
            </motion.span>
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: reduced ? 0 : 0.22 }}
            style={{ overflow: 'hidden' }}
          >
            <div className="roadmap-drill-list">
              {dayPlan.exercises.map((ex, idx) => (
                <div key={idx} className="roadmap-drill-item">
                  <div>
                    <strong style={{ fontSize: '0.88rem' }}>{ex.name}</strong>
                    <div className="muted" style={{ fontSize: '0.8rem' }}>
                      {ex.sets} sets &times; {ex.repsOrDuration}
                    </div>
                  </div>
                  <span className="badge badge-neutral">
                    <Clock size={11} /> Rest {ex.restSec}s
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
