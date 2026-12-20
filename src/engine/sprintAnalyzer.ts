import { CALIBRATION_CONFIG } from '../config/calibration';
import { PoseLandmark, SprintAnalysisResult } from '../types/pose';
import { getVisibility, isValidLandmark, midpoint, POSE_IDX } from './geometry';

export interface SprintFrameSample {
  timeSec: number;
  landmarks: PoseLandmark[] | null;
}

/**
 * Tracks athlete's hip midpoint across normalized video X coordinates [0..1]
 * to detect crossing of user-marked startX and finishX reference lines.
 */
export function analyzeSprintVideo(
  samples: SprintFrameSample[],
  distanceM: number,
  startX: number,
  finishX: number
): SprintAnalysisResult {
  const cfg = CALIBRATION_CONFIG.sprint;

  if (!Number.isFinite(distanceM) || distanceM < cfg.minDistanceM || distanceM > cfg.maxDistanceM) {
    return {
      reliable: false,
      distanceM,
      elapsedSec: null,
      avgSpeedMps: null,
      startCrossingSec: null,
      finishCrossingSec: null,
      rejectionReason: `Course distance must be between ${cfg.minDistanceM} m and ${cfg.maxDistanceM} m.`,
    };
  }

  if (Math.abs(finishX - startX) < 0.15) {
    return {
      reliable: false,
      distanceM,
      elapsedSec: null,
      avgSpeedMps: null,
      startCrossingSec: null,
      finishCrossingSec: null,
      rejectionReason: 'Start and finish reference lines are too close together.',
    };
  }

  const direction = finishX > startX ? 1 : -1;
  const tracked: { sampleIdx: number; timeSec: number; hipX: number }[] = [];

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    if (!s.landmarks || s.landmarks.length < 25) continue;
    const lh = s.landmarks[POSE_IDX.LEFT_HIP];
    const rh = s.landmarks[POSE_IDX.RIGHT_HIP];
    const visL = isValidLandmark(lh) ? getVisibility(lh) : 0;
    const visR = isValidLandmark(rh) ? getVisibility(rh) : 0;

    let hipX: number;
    if (
      visL >= CALIBRATION_CONFIG.minLandmarkVisibility &&
      visR >= CALIBRATION_CONFIG.minLandmarkVisibility
    ) {
      hipX = midpoint(lh, rh).x;
    } else if (visL >= CALIBRATION_CONFIG.minLandmarkVisibility) {
      hipX = lh.x;
    } else if (visR >= CALIBRATION_CONFIG.minLandmarkVisibility) {
      hipX = rh.x;
    } else {
      continue;
    }

    tracked.push({ sampleIdx: i, timeSec: s.timeSec, hipX });
  }

  if (tracked.length < 4) {
    return {
      reliable: false,
      distanceM,
      elapsedSec: null,
      avgSpeedMps: null,
      startCrossingSec: null,
      finishCrossingSec: null,
      rejectionReason: `Unreliable video: insufficient hip tracking (${tracked.length}/${samples.length} frames tracked).`,
    };
  }

  const xs = tracked.map((t) => t.hipX);
  const minPct = Math.round(Math.min(...xs) * 100);
  const maxPct = Math.round(Math.max(...xs) * 100);
  const firstPct = Math.round(xs[0] * 100);
  const lastPct = Math.round(xs[xs.length - 1] * 100);

  const findCrossingTime = (
    lineX: number,
    fromIndex: number
  ): { timeSec: number; index: number } | null => {
    for (let i = Math.max(1, fromIndex); i < tracked.length; i++) {
      const prev = tracked[i - 1];
      const cur = tracked[i];
      const prevDiff = (prev.hipX - lineX) * direction;
      const curDiff = (cur.hipX - lineX) * direction;

      if (prevDiff < 0 && curDiff >= 0) {
        const denom = cur.hipX - prev.hipX;
        const frac = Math.abs(denom) > 1e-6 ? (lineX - prev.hipX) / denom : 0;
        const clampedFrac = Math.max(0, Math.min(1, frac));
        return {
          timeSec: prev.timeSec + clampedFrac * (cur.timeSec - prev.timeSec),
          index: i,
        };
      }
    }
    return null;
  };

  const startCross = findCrossingTime(startX, 1);
  if (!startCross) {
    return {
      reliable: false,
      distanceM,
      elapsedSec: null,
      avgSpeedMps: null,
      startCrossingSec: null,
      finishCrossingSec: null,
      rejectionReason: `Runner hip (observed ${firstPct}%→${lastPct}%, span ${minPct}%–${maxPct}%) never crossed Start Line (${Math.round(startX * 100)}%). Use a stationary camera or adjust Start/Finish lines or swap direction.`,
    };
  }

  const finishCross = findCrossingTime(finishX, startCross.index);
  if (!finishCross) {
    return {
      reliable: false,
      distanceM,
      elapsedSec: null,
      avgSpeedMps: null,
      startCrossingSec: Number(startCross.timeSec.toFixed(3)),
      finishCrossingSec: null,
      rejectionReason: `Runner crossed Start (${Math.round(startX * 100)}%) at ${startCross.timeSec.toFixed(2)}s, but hip (span ${minPct}%–${maxPct}%) never reached Finish (${Math.round(finishX * 100)}%). Move Finish inside ${maxPct}% or use a wider stationary camera.`,
    };
  }

  // Verify tracking continuity specifically across the in-course segment [startCross .. finishCross]
  const startSampleIdx = tracked[Math.max(0, startCross.index - 1)].sampleIdx;
  const endSampleIdx = tracked[finishCross.index].sampleIdx;
  const segmentTotalFrames = Math.max(1, endSampleIdx - startSampleIdx + 1);
  const segmentTrackedFrames = finishCross.index - Math.max(0, startCross.index - 1) + 1;
  const segmentTrackedRatio = segmentTrackedFrames / segmentTotalFrames;

  if (segmentTrackedRatio < cfg.minTrackedRatio) {
    return {
      reliable: false,
      distanceM,
      elapsedSec: null,
      avgSpeedMps: null,
      startCrossingSec: Number(startCross.timeSec.toFixed(3)),
      finishCrossingSec: Number(finishCross.timeSec.toFixed(3)),
      rejectionReason: `Unreliable video: hip tracking dropped between Start and Finish (${Math.round(segmentTrackedRatio * 100)}% continuity).`,
    };
  }

  const elapsedSec = finishCross.timeSec - startCross.timeSec;
  if (elapsedSec < cfg.minElapsedSec) {
    return {
      reliable: false,
      distanceM,
      elapsedSec: Number(elapsedSec.toFixed(3)),
      avgSpeedMps: null,
      startCrossingSec: Number(startCross.timeSec.toFixed(3)),
      finishCrossingSec: Number(finishCross.timeSec.toFixed(3)),
      rejectionReason: `Elapsed time (${elapsedSec.toFixed(2)} s) is implausibly short; video rejected.`,
    };
  }

  const avgSpeedMps = distanceM / elapsedSec;

  return {
    reliable: true,
    distanceM,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    avgSpeedMps: Number(avgSpeedMps.toFixed(2)),
    startCrossingSec: Number(startCross.timeSec.toFixed(2)),
    finishCrossingSec: Number(finishCross.timeSec.toFixed(2)),
    rejectionReason: null,
  };
}
