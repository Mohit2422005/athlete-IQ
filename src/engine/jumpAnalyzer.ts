import { CALIBRATION_CONFIG } from '../config/calibration';
import { JumpAnalysisResult, PoseLandmark } from '../types/pose';
import { getVisibility, isValidLandmark, POSE_IDX } from './geometry';

export interface JumpFrameSample {
  timeSec: number;
  landmarks: PoseLandmark[] | null;
}

const UNCERTAINTY_WARNING =
  'Estimate from flight-time formula h = gT²/8. Smartphone/webcam frame rates and knee-tucking introduce uncertainty; not laboratory-grade.';

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

/**
 * Analyzes a sequence of timestamped pose frames from a vertical jump video.
 * Detects standing ankle baseline (or floor percentile in mid-motion clips),
 * take-off, flight, and landing, selecting the cleanest plausible jump arc.
 */
export function analyzeVerticalJump(samples: JumpFrameSample[]): JumpAnalysisResult {
  const cfg = CALIBRATION_CONFIG.jump;
  const validSamples: { timeSec: number; ankleY: number; vis: number; bodyHeight: number | null }[] = [];

  for (const s of samples) {
    if (!s.landmarks || s.landmarks.length < 29) continue;
    const la = s.landmarks[POSE_IDX.LEFT_ANKLE];
    const ra = s.landmarks[POSE_IDX.RIGHT_ANKLE];
    const visL = isValidLandmark(la) ? getVisibility(la) : 0;
    const visR = isValidLandmark(ra) ? getVisibility(ra) : 0;

    let ankleY: number;
    let vis: number;
    if (visL >= CALIBRATION_CONFIG.minLandmarkVisibility && visR >= CALIBRATION_CONFIG.minLandmarkVisibility) {
      ankleY = (la.y + ra.y) / 2;
      vis = (visL + visR) / 2;
    } else if (visL >= CALIBRATION_CONFIG.minLandmarkVisibility) {
      ankleY = la.y;
      vis = visL;
    } else if (visR >= CALIBRATION_CONFIG.minLandmarkVisibility) {
      ankleY = ra.y;
      vis = visR;
    } else {
      continue;
    }

    const nose = s.landmarks[POSE_IDX.NOSE];
    const bodyHeight =
      isValidLandmark(nose) && getVisibility(nose) >= 0.3 && ankleY > nose.y
        ? ankleY - nose.y
        : null;

    validSamples.push({ timeSec: s.timeSec, ankleY, vis, bodyHeight });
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

  // Estimate standing floor ankle Y: use initial frames if stable standing, else floor percentile
  const initialSlice = validSamples.slice(0, cfg.minBaselineFrames).map((v) => v.ankleY);
  const initialSpread = Math.max(...initialSlice) - Math.min(...initialSlice);
  const sortedAnkleY = validSamples.map((v) => v.ankleY).sort((a, b) => a - b);
  const groundY =
    initialSpread <= 0.025
      ? initialSlice.reduce((acc, y) => acc + y, 0) / initialSlice.length
      : percentile(sortedAnkleY, 0.8);

  const heights = validSamples
    .map((v) => v.bodyHeight)
    .filter((h): h is number => h !== null)
    .sort((a, b) => a - b);
  const medianBodyHeight = heights.length > 0 ? percentile(heights, 0.5) : 0.72;
  const takeoffThreshold = Math.min(
    cfg.takeoffThresholdNormY,
    Math.max(0.018, medianBodyHeight * 0.045)
  );

  // Collect all complete [takeoff, landing] arcs across the video
  const arcs: { takeoffSec: number; landingSec: number; flightMs: number }[] = [];
  const rejectedFlightsMs: number[] = [];
  let activeTakeoff: number | null = null;
  let seenAnyTakeoff = false;

  const startIdx = initialSpread <= 0.025 ? cfg.minBaselineFrames : 0;
  for (let i = startIdx; i < validSamples.length; i++) {
    const cur = validSamples[i];
    const airborne = groundY - cur.ankleY >= takeoffThreshold;

    if (activeTakeoff === null && airborne) {
      activeTakeoff = cur.timeSec;
      seenAnyTakeoff = true;
    } else if (activeTakeoff !== null && !airborne) {
      const flightMs = Math.round((cur.timeSec - activeTakeoff) * 1000);
      if (flightMs >= cfg.minFlightMs && flightMs <= cfg.maxFlightMs) {
        arcs.push({ takeoffSec: activeTakeoff, landingSec: cur.timeSec, flightMs });
      } else {
        rejectedFlightsMs.push(flightMs);
      }
      activeTakeoff = null;
    }
  }

  if (arcs.length === 0) {
    if (!seenAnyTakeoff || rejectedFlightsMs.length === 0) {
      return {
        reliable: false,
        flightTimeMs: null,
        jumpHeightCm: null,
        takeoffTimeSec: activeTakeoff,
        landingTimeSec: null,
        confidenceLabel: 'UNRELIABLE',
        warning: 'Could not clearly detect both take-off and landing phases.',
      };
    }

    const bestOutOfBounds = rejectedFlightsMs.sort((a, b) => b - a)[0];
    return {
      reliable: false,
      flightTimeMs: bestOutOfBounds,
      jumpHeightCm: null,
      takeoffTimeSec: null,
      landingTimeSec: null,
      confidenceLabel: 'UNRELIABLE',
      warning: `Detected flight time (${bestOutOfBounds} ms) is outside plausible jump bounds.`,
    };
  }

  // Pick the best plausible jump arc (highest valid flight duration)
  const bestArc = [...arcs].sort((a, b) => b.flightMs - a.flightMs)[0];
  const flightSec = bestArc.landingSec - bestArc.takeoffSec;
  const flightTimeMs = bestArc.flightMs;

  // h = g * T^2 / 8 (converted to cm)
  const jumpHeightCm = Number(
    (((cfg.gravityMps2 * flightSec * flightSec) / 8) * 100).toFixed(1)
  );

  const avgVis = validSamples.reduce((acc, s) => acc + s.vis, 0) / validSamples.length;
  const confidenceLabel = avgVis >= 0.8 ? 'HIGH' : avgVis >= 0.65 ? 'MODERATE' : 'LOW';

  return {
    reliable: true,
    flightTimeMs,
    jumpHeightCm,
    takeoffTimeSec: Number(bestArc.takeoffSec.toFixed(3)),
    landingTimeSec: Number(bestArc.landingSec.toFixed(3)),
    confidenceLabel,
    warning: UNCERTAINTY_WARNING,
  };
}
