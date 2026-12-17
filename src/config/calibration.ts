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
    description: 'Deep parallel/below-parallel squat (<= 92°) & strict full lockout (>= 162°).',
    smoothingAlpha: 0.35,
    minLandmarkVisibility: 0.55,
    sideSwitchHysteresis: 0.08,
    frameBounds: { minY: 0.03, maxY: 0.97 },
    squat: {
      standingMinAngleDeg: 162,
      descendingStartAngleDeg: 152,
      halfSquatTriggerMaxAngleDeg: 138,
      bottomMaxAngleDeg: 92,
      ascendingExitAngleDeg: 104,
      minBottomHoldMs: 100,
      repCooldownMs: 380,
      maxRepDurationMs: 9000,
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
    description: 'Calibrated for laptop webcams (<= 100° bottom, >= 156° standing, ignores < 138° micro-bends).',
    smoothingAlpha: 0.38,
    minLandmarkVisibility: 0.48,
    sideSwitchHysteresis: 0.08,
    frameBounds: { minY: 0.02, maxY: 0.985 },
    squat: {
      standingMinAngleDeg: 156,
      descendingStartAngleDeg: 148,
      halfSquatTriggerMaxAngleDeg: 138,
      bottomMaxAngleDeg: 100,
      ascendingExitAngleDeg: 110,
      minBottomHoldMs: 70,
      repCooldownMs: 320,
      maxRepDurationMs: 9000,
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
    label: 'Accessible / Diagonal Cam',
    description: 'Forgiving thresholds (<= 108° bottom, >= 150° standing) for tight rooms or diagonal cameras.',
    smoothingAlpha: 0.4,
    minLandmarkVisibility: 0.4,
    sideSwitchHysteresis: 0.1,
    frameBounds: { minY: 0.01, maxY: 0.99 },
    squat: {
      standingMinAngleDeg: 150,
      descendingStartAngleDeg: 143,
      halfSquatTriggerMaxAngleDeg: 134,
      bottomMaxAngleDeg: 108,
      ascendingExitAngleDeg: 116,
      minBottomHoldMs: 50,
      repCooldownMs: 300,
      maxRepDurationMs: 10000,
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
