import { CALIBRATION_CONFIG } from '../config/calibration';
import { JumpAnalysisResult, PoseLandmark } from '../types/pose';
import { getVisibility, POSE_IDX } from './geometry';

export interface JumpFrameSample {
  timeSec: number;
  landmarks: PoseLandmark[] | null;
}

const UNCERTAINTY_WARNING =
  'Estimate from flight-time formula h = gT²/8. Smartphone/webcam frame rates and knee-tucking introduce uncertainty; not laboratory-grade.';

/**
 * Analyzes a sequence of timestamped pose frames from a vertical jump video.
 * Detects initial standing ankle baseline, take-off, flight, and landing.
 */
export function analyzeVerticalJump(samples: JumpFrameSample[]): JumpAnalysisResult {
  const cfg = CALIBRATION_CONFIG.jump;
  const validSamples: { timeSec: number; ankleY: number; vis: number }[] = [];

  for (const s of samples) {
    if (!s.landmarks || s.landmarks.length < 29) continue;
    const la = s.landmarks[POSE_IDX.LEFT_ANKLE];
    const ra = s.landmarks[POSE_IDX.RIGHT_ANKLE];
    const vis = Math.min(getVisibility(la), getVisibility(ra));
    if (vis < CALIBRATION_CONFIG.minLandmarkVisibility) continue;
    validSamples.push({
      timeSec: s.timeSec,
      ankleY: (la.y + ra.y) / 2,
      vis,
    });
  }

  if (validSamples.length < cfg.minBaselineFrames + 4) {
    return {
      reliable: false,
      flightTimeMs: null,
      jumpHeightCm: null,
      takeoffTimeSec: null,
      landingTimeSec: null,
      confidenceLabel: 'UNRELIABLE',
      warning: 'Insufficient clear ankle tracking frames to estimate vertical jump.',
    };
  }

  // Baseline standing ankle Y from first N valid frames (smaller Y = higher in image)
  const baselineSlice = validSamples.slice(0, cfg.minBaselineFrames);
  const baselineY =
    baselineSlice.reduce((acc, item) => acc + item.ankleY, 0) / baselineSlice.length;

  let takeoffTimeSec: number | null = null;
  let landingTimeSec: number | null = null;

  for (let i = cfg.minBaselineFrames; i < validSamples.length; i++) {
    const cur = validSamples[i];
    const airborne = baselineY - cur.ankleY >= cfg.takeoffThresholdNormY;
    if (takeoffTimeSec === null && airborne) {
      takeoffTimeSec = cur.timeSec;
    } else if (takeoffTimeSec !== null && !airborne) {
      landingTimeSec = cur.timeSec;
      break;
    }
  }

  if (takeoffTimeSec === null || landingTimeSec === null) {
    return {
      reliable: false,
      flightTimeMs: null,
      jumpHeightCm: null,
      takeoffTimeSec,
      landingTimeSec,
      confidenceLabel: 'UNRELIABLE',
      warning: 'Could not clearly detect both take-off and landing phases.',
    };
  }

  const flightSec = landingTimeSec - takeoffTimeSec;
  const flightTimeMs = Math.round(flightSec * 1000);

  if (flightTimeMs < cfg.minFlightMs || flightTimeMs > cfg.maxFlightMs) {
    return {
      reliable: false,
      flightTimeMs,
      jumpHeightCm: null,
      takeoffTimeSec,
      landingTimeSec,
      confidenceLabel: 'UNRELIABLE',
      warning: `Detected flight time (${flightTimeMs} ms) is outside plausible jump bounds.`,
    };
  }

  // h = g * T^2 / 8 (converted to cm)
  const jumpHeightCm = Number(
    (((cfg.gravityMps2 * flightSec * flightSec) / 8) * 100).toFixed(1)
  );

  const avgVis =
    validSamples.reduce((acc, s) => acc + s.vis, 0) / validSamples.length;
  const confidenceLabel = avgVis >= 0.8 ? 'HIGH' : avgVis >= 0.65 ? 'MODERATE' : 'LOW';

  return {
    reliable: true,
    flightTimeMs,
    jumpHeightCm,
    takeoffTimeSec: Number(takeoffTimeSec.toFixed(3)),
    landingTimeSec: Number(landingTimeSec.toFixed(3)),
    confidenceLabel,
    warning: UNCERTAINTY_WARNING,
  };
}
