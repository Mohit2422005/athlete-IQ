import { CheckCircle2, XCircle } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

interface RepCountersProps {
  validReps: number;
  invalidReps: number;
}

export function RepCounters({ validReps, invalidReps }: RepCountersProps) {
  const reduced = useReducedMotion();

  return (
    <div className="grid-2">
      <motion.div
        key={`valid-${validReps}`}
        className="metric-tile white"
        style={{ borderColor: 'rgba(33, 134, 91, 0.4)' }}
        initial={
          reduced || validReps === 0
            ? false
            : { scale: 1.05, backgroundColor: 'rgba(33, 134, 91, 0.14)' }
        }
        animate={{ scale: 1, backgroundColor: '#FFFFFF' }}
        transition={{ duration: reduced ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
      >
        <span
          className="metric-label"
          style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--perf-green)' }}
        >
          <CheckCircle2 size={14} /> Valid Reps
        </span>
        <span className="metric-value green">{validReps}</span>
      </motion.div>

      <motion.div
        key={`invalid-${invalidReps}`}
        className="metric-tile white"
        style={{ borderColor: 'rgba(216, 61, 61, 0.4)' }}
        initial={
          reduced || invalidReps === 0
            ? false
            : { x: -5, backgroundColor: 'rgba(216, 61, 61, 0.14)' }
        }
        animate={{ x: 0, backgroundColor: '#FFFFFF' }}
        transition={{
          duration: reduced ? 0 : 0.36,
          type: reduced ? 'tween' : 'spring',
          stiffness: 420,
          damping: 18,
        }}
      >
        <span
          className="metric-label"
          style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--error-red)' }}
        >
          <XCircle size={14} /> Invalid Reps
        </span>
        <span className="metric-value red">{invalidReps}</span>
      </motion.div>
    </div>
  );
}
