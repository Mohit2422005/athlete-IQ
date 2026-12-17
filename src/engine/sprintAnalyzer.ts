import { CALIBRATION_CONFIG } from '../config/calibration';
import { PoseLandmark, SprintAnalysisResult } from '../types/pose';
import { getVisibility, midpoint, POSE_IDX } from './geometry';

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
  const tracked: { timeSec: number; hipX: number }[] = [];

  for (const s of samples) {
    if (!s.landmarks || s.landmarks.length < 25) continue;
    const lh = s.landmarks[POSE_IDX.LEFT_HIP];
    const rh = s.landmarks[POSE_IDX.RIGHT_HIP];
    if (
      getVisibility(lh) < CALIBRATION_CONFIG.minLandmarkVisibility &&
      getVisibility(rh) < CALIBRATION_CONFIG.minLandmarkVisibility
    ) {
      continue;
    }
    const hipMid = midpoint(lh, rh);
    tracked.push({ timeSec: s.timeSec, hipX: hipMid.x });
  }

  const trackedRatio = tracked.length / Math.max(1, samples.length);
  if (tracked.length < 4 || trackedRatio < cfg.minTrackedRatio) {
    return {
      reliable: false,
      distanceM,
      elapsedSec: null,
      avgSpeedMps: null,
      startCrossingSec: null,
      finishCrossingSec: null,
      rejectionReason: 'Unreliable video: insufficient hip-midpoint tracking across frames.',
    };
  }

  const findCrossingTime = (lineX: number, fromIndex: number): { timeSec: number; index: number } | null => {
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
      rejectionReason: 'Athlete hip midpoint never crossed the start reference line.',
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
      rejectionReason: 'Athlete hip midpoint never crossed the finish reference line after start.',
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
