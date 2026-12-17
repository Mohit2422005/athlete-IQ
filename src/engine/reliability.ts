import { AssessmentReliability, ReliabilityTier } from '../types/athlete';

export interface ReliabilityInputs {
  totalFrames: number;
  trackedFrames: number;
  framingPassFrames: number;
  visibilitySum: number;
  multiPersonFrames: number;
  discontinuityFrames: number;
}

/**
 * Computes a separate heuristic Assessment Reliability Index (0-100).
 * Never confuses measurement quality with athlete fitness performance,
 * and is not presented as a calibrated probability of accuracy.
 */
export function computeAssessmentReliability(input: ReliabilityInputs): AssessmentReliability {
  const total = Math.max(1, input.totalFrames);
  const trackingContinuityPct = Math.round((input.trackedFrames / total) * 100);
  const framingPassPct = Math.round((input.framingPassFrames / total) * 100);
  const avgVisibility = Number(
    (input.visibilitySum / Math.max(1, input.trackedFrames)).toFixed(2)
  );

  const penalty =
    Math.min(25, input.multiPersonFrames * 3) +
    Math.min(25, input.discontinuityFrames * 5);

  const rawIndex =
    avgVisibility * 100 * 0.4 +
    trackingContinuityPct * 0.35 +
    framingPassPct * 0.25 -
    penalty;

  const index = Math.max(0, Math.min(100, Math.round(rawIndex)));

  let tier: ReliabilityTier = 'LOW';
  if (index >= 78 && trackingContinuityPct >= 80) {
    tier = 'HIGH';
  } else if (index >= 55 && trackingContinuityPct >= 60) {
    tier = 'MODERATE';
  }

  const notes: string[] = [
    'Heuristic quality indicator (not a calibrated accuracy probability).',
  ];
  if (trackingContinuityPct < 75) {
    notes.push('Frequent tracking loss detected; retest in better lighting.');
  }
  if (framingPassPct < 75) {
    notes.push('Full body was outside camera bounds in several frames.');
  }
  if (input.multiPersonFrames > 0) {
    notes.push(`Multiple people detected in ${input.multiPersonFrames} frame(s).`);
  }
  if (input.discontinuityFrames > 0) {
    notes.push(`Frame timing discontinuities detected (${input.discontinuityFrames}).`);
  }

  return {
    index,
    tier,
    avgVisibility,
    trackingContinuityPct,
    framingPassPct,
    notes,
  };
}
