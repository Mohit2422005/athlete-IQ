export interface PoseLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export type BodySide = 'left' | 'right';

export interface CameraQualityReport {
  personDetected: boolean;
  multiplePeople: boolean;
  personCount: number;
  fullBodyVisible: boolean;
  requiredLandmarksVisible: boolean;
  avgVisibility: number;
  isAcceptable: boolean;
  guidanceKey:
    | 'ok'
    | 'no_person'
    | 'multiple_people'
    | 'move_back'
    | 'low_visibility';
}

export type SquatState =
  | 'WAITING_FOR_STANDING'
  | 'READY'
  | 'DESCENDING'
  | 'BOTTOM_REACHED'
  | 'ASCENDING'
  | 'COMPLETED';

export interface SquatDiagnostics {
  activeSide: BodySide | null;
  rawKneeAngleDeg: number | null;
  filteredKneeAngleDeg: number | null;
  state: SquatState;
  landmarkVisibility: number;
  baselineAngleDeg: number | null;
  attemptStarted: boolean;
  depthReached: boolean;
  lastTransition: string;
  validReps: number;
  invalidReps: number;
}

export interface SquatStepResult {
  state: SquatState;
  validReps: number;
  invalidReps: number;
  kneeAngleDeg: number | null;
  activeSide: BodySide | null;
  feedbackKey: string | null;
  event: 'none' | 'valid_rep' | 'invalid_rep';
  diagnostics?: SquatDiagnostics;
}

export type SitupState =
  | 'WAITING'
  | 'LIFTING'
  | 'COMPLETED_TOP'
  | 'RETURNING'
  | 'COMPLETED';

export interface SitupStepResult {
  state: SitupState;
  validReps: number;
  invalidReps: number;
  hipAngleDeg: number | null;
  activeSide: BodySide | null;
  feedbackKey: string | null;
  event: 'none' | 'valid_rep' | 'invalid_rep';
}

export interface JumpAnalysisResult {
  reliable: boolean;
  flightTimeMs: number | null;
  jumpHeightCm: number | null;
  takeoffTimeSec: number | null;
  landingTimeSec: number | null;
  confidenceLabel: 'HIGH' | 'MODERATE' | 'LOW' | 'UNRELIABLE';
  warning: string;
}

export interface SprintAnalysisResult {
  reliable: boolean;
  distanceM: number;
  elapsedSec: number | null;
  avgSpeedMps: number | null;
  startCrossingSec: number | null;
  finishCrossingSec: number | null;
  rejectionReason: string | null;
}
