export type AgeCategory = 'U14' | 'U16' | 'U19' | 'OPEN';

export type AssessmentType = 'squat' | 'situp' | 'jump' | 'sprint';

export type LanguageCode = 'en' | 'ta' | 'hi';

export interface AthleteProfile {
  id: string;
  displayName: string;
  ageCategory: AgeCategory;
  district: string;
  schoolOrCollege: string;
  consentGiven: boolean;
  guardianConsentGiven?: boolean;
  consentTimestamp: string;
  isPublicPassport: boolean;
  /** Explicit opt-in for appearing in Coach/Scout discovery. Private (false) by default. */
  sharedWithCoaches?: boolean;
  /** Optional supporting PE teacher / facilitator on a shared device. */
  facilitatedBy?: string;
  isDemo: boolean;
  createdAt: string;
}

export interface RawAssessmentMetrics {
  validReps?: number;
  invalidReps?: number;
  minKneeAngleDeg?: number;
  minHipAngleDeg?: number;
  flightTimeMs?: number;
  jumpHeightCm?: number;
  sprintDistanceM?: number;
  sprintTimeSec?: number;
  avgSpeedMps?: number;
  durationSec?: number;
}

export type ReliabilityTier = 'HIGH' | 'MODERATE' | 'LOW';

export interface AssessmentReliability {
  /** Heuristic quality indicator (0-100). Not a calibrated probability of accuracy. */
  index: number;
  tier: ReliabilityTier;
  avgVisibility: number;
  trackingContinuityPct: number;
  framingPassPct: number;
  notes: string[];
}

export interface SessionIntegrity {
  challengePrompt?: string;
  challengePassed?: boolean;
  multiPersonFrames: number;
  discontinuityFrames: number;
  status: 'VERIFIED_SESSION' | 'FLAGGED' | 'UNRELIABLE';
}

export interface AssessmentRecord {
  id: string;
  athleteId: string;
  testType: AssessmentType;
  timestamp: string;
  inputMode: 'live_webcam' | 'uploaded_video';
  language: LanguageCode;
  rawMetrics: RawAssessmentMetrics;
  reliability: AssessmentReliability;
  integrity: SessionIntegrity;
  isDemo?: boolean;
}

export interface CategoryScores {
  speed: number | null;
  lowerBodyPower: number | null;
  coreEndurance: number | null;
  movementControl: number | null;
}

export type CoachRole = 'COACH' | 'SCOUT' | 'PE_TEACHER';

export interface CoachProfile {
  id: string;
  displayName: string;
  role: CoachRole;
  district: string;
  organization: string;
  sportSpecialty: string;
  privacyPledgeAccepted: boolean;
  isDemo?: boolean;
  createdAt: string;
}

export interface CoachNote {
  id: string;
  athleteId: string;
  coachId: string;
  coachName: string;
  note: string;
  createdAt: string;
}

export interface TrialInvitation {
  id: string;
  athleteId: string;
  coachId?: string;
  coachName?: string;
  venue: string;
  date: string;
  notes: string;
  status: 'INVITED' | 'ACCEPTED' | 'REJECTED';
  respondedAt?: string;
  createdAt: string;
}

export interface FacilitatorSettings {
  enabled: boolean;
  facilitatorName: string;
  centerName: string;
}

/** Discriminated union for prototype RBAC session state. */
export type AuthSession =
  | {
      role: 'ATHLETE';
      athleteId: string;
      displayName: string;
      isDemo: boolean;
      loggedInAt: string;
    }
  | {
      role: 'COACH';
      coachId: string;
      displayName: string;
      organization: string;
      isDemo: boolean;
      loggedInAt: string;
    }
  | null;

export interface AthleteIQStoreV1 {
  schemaVersion: 1;
  authSession: AuthSession;
  athletes: AthleteProfile[];
  assessments: AssessmentRecord[];
  activeAthleteId: string | null;
  coaches: CoachProfile[];
  activeCoachId: string | null;
  coachNotes: CoachNote[];
  language: LanguageCode;
  shortlistedAthleteIds: string[];
  trialInvitations: TrialInvitation[];
  facilitatorMode?: FacilitatorSettings;
}
