export type CalibrationPresetId = 'strict' | 'balanced' | 'accessible';

export interface ExerciseCalibrationProfile {
  id: CalibrationPresetId;
  label: string;
  description: string;
  smoothingAlpha: number;
  minLandmarkVisibility: number;
  sideSwitchHysteresis: number;
  frameBounds: {
    minY: number;
    maxY: number;
  };
  squat: {
    standingMinAngleDeg: number;
    descendingStartAngleDeg: number;
    halfSquatTriggerMaxAngleDeg: number;
    bottomMaxAngleDeg: number;
    ascendingExitAngleDeg: number;
    minBottomHoldMs: number;
    repCooldownMs: number;
    maxRepDurationMs: number;
    standingCalibrationFrames: number;
    maxStandingNoiseDeg: number;
    minDescentFromBaselineDeg: number;
    minDescentFrames: number;
    minBottomFrames: number;
    minStandingReturnFrames: number;
    minAttemptDurationMs: number;
    trackingLossResetMs: number;
  };
  situp: {
    lyingMinAngleDeg: number;
    liftingStartAngleDeg: number;
    halfSitupTriggerMaxAngleDeg: number;
    topMaxAngleDeg: number;
    returningExitAngleDeg: number;
    minTopHoldMs: number;
    repCooldownMs: number;
    maxRepDurationMs: number;
  };
}

export const CALIBRATION_PRESETS: Record<CalibrationPresetId, ExerciseCalibrationProfile> = {
  strict: {
    id: 'strict',
    label: 'Strict Competition',
    description: 'Deep parallel/below-parallel squat (<= 95°) & strict lockout (>= 160°).',
    smoothingAlpha: 0.45,
    minLandmarkVisibility: 0.48,
    sideSwitchHysteresis: 0.08,
    frameBounds: { minY: 0.02, maxY: 0.98 },
    squat: {
      standingMinAngleDeg: 160,
      descendingStartAngleDeg: 150,
      halfSquatTriggerMaxAngleDeg: 136,
      bottomMaxAngleDeg: 95,
      ascendingExitAngleDeg: 106,
      minBottomHoldMs: 50,
      repCooldownMs: 320,
      maxRepDurationMs: 9000,
      standingCalibrationFrames: 3,
      maxStandingNoiseDeg: 12,
      minDescentFromBaselineDeg: 14,
      minDescentFrames: 2,
      minBottomFrames: 1,
      minStandingReturnFrames: 2,
      minAttemptDurationMs: 160,
      trackingLossResetMs: 1500,
    },
    situp: {
      lyingMinAngleDeg: 125,
      liftingStartAngleDeg: 116,
      halfSitupTriggerMaxAngleDeg: 102,
      topMaxAngleDeg: 64,
      returningExitAngleDeg: 75,
      minTopHoldMs: 80,
      repCooldownMs: 380,
      maxRepDurationMs: 9000,
    },
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced (Recommended)',
    description: 'Tuned for laptop webcams (<= 112° bottom, >= 152° standing, half squats >= 113°–132° rejected).',
    smoothingAlpha: 0.5,
    minLandmarkVisibility: 0.36,
    sideSwitchHysteresis: 0.08,
    frameBounds: { minY: 0.01, maxY: 0.995 },
    squat: {
      standingMinAngleDeg: 152,
      descendingStartAngleDeg: 144,
      halfSquatTriggerMaxAngleDeg: 132,
      bottomMaxAngleDeg: 112,
      ascendingExitAngleDeg: 117,
      minBottomHoldMs: 30,
      repCooldownMs: 280,
      maxRepDurationMs: 9000,
      standingCalibrationFrames: 3,
      maxStandingNoiseDeg: 12,
      minDescentFromBaselineDeg: 12,
      minDescentFrames: 2,
      minBottomFrames: 1,
      minStandingReturnFrames: 2,
      minAttemptDurationMs: 150,
      trackingLossResetMs: 1500,
    },
    situp: {
      lyingMinAngleDeg: 122,
      liftingStartAngleDeg: 114,
      halfSitupTriggerMaxAngleDeg: 102,
      topMaxAngleDeg: 68,
      returningExitAngleDeg: 78,
      minTopHoldMs: 60,
      repCooldownMs: 320,
      maxRepDurationMs: 9000,
    },
  },
  accessible: {
    id: 'accessible',
    label: 'Accessible / Front-Diagonal Cam',
    description: 'Best for facing/diagonal webcams (<= 118° bottom, >= 148° standing).',
    smoothingAlpha: 0.52,
    minLandmarkVisibility: 0.32,
    sideSwitchHysteresis: 0.1,
    frameBounds: { minY: 0.005, maxY: 0.998 },
    squat: {
      standingMinAngleDeg: 148,
      descendingStartAngleDeg: 140,
      halfSquatTriggerMaxAngleDeg: 132,
      bottomMaxAngleDeg: 118,
      ascendingExitAngleDeg: 125,
      minBottomHoldMs: 20,
      repCooldownMs: 260,
      maxRepDurationMs: 10000,
      standingCalibrationFrames: 3,
      maxStandingNoiseDeg: 14,
      minDescentFromBaselineDeg: 11,
      minDescentFrames: 2,
      minBottomFrames: 1,
      minStandingReturnFrames: 2,
      minAttemptDurationMs: 140,
      trackingLossResetMs: 1500,
    },
    situp: {
      lyingMinAngleDeg: 118,
      liftingStartAngleDeg: 110,
      halfSitupTriggerMaxAngleDeg: 98,
      topMaxAngleDeg: 74,
      returningExitAngleDeg: 84,
      minTopHoldMs: 50,
      repCooldownMs: 300,
      maxRepDurationMs: 10000,
    },
  },
};

/**
 * Central biomechanics & camera calibration thresholds.
 * Marked as PROVISIONAL prototype configuration — not clinical or universal truth.
 */
export const CALIBRATION_CONFIG = {
  provisionalLabel: 'PROVISIONAL PROTOTYPE THRESHOLDS',
  ...CALIBRATION_PRESETS.balanced,
  jump: {
    gravityMps2: 9.81,
    minBaselineFrames: 5,
    takeoffThresholdNormY: 0.032,
    minFlightMs: 140,
    maxFlightMs: 950,
  },
  sprint: {
    minDistanceM: 5,
    maxDistanceM: 100,
    minElapsedSec: 0.4,
    minTrackedRatio: 0.55,
  },
  integrity: {
    maxTimestampJumpMs: 600,
  },
} as const;
