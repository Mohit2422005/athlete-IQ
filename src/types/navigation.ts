export type AthleteRoute =
  | '/athlete/dashboard'
  | '/athlete/register'
  | '/athlete/assessments'
  | '/athlete/assessments/live'
  | '/athlete/assessments/video'
  | '/athlete/results'
  | '/athlete/passport'
  | '/athlete/training'
  | '/athlete/progress'
  | '/athlete/leaderboard';

export type CoachRoute =
  | '/coach/dashboard'
  | '/coach/discover'
  | '/coach/compare'
  | '/coach/shortlisted'
  | '/coach/invitations';

export type AppRoute = '/login' | AthleteRoute | CoachRoute;

export type PageId = AppRoute;
