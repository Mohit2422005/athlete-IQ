import {
  Activity,
  Award,
  Camera,
  Check,
  Compass,
  Download,
  Flame,
  Medal,
  QrCode,
  Share2,
  ShieldCheck,
  Trophy,
  Upload,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';
import { ChangeEvent, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AthleteProfileCard } from '../components/cards/AthleteProfileCard';
import { LeaderboardRow } from '../components/cards/LeaderboardRow';
import { MetricCard } from '../components/cards/MetricCard';
import { SportRecommendationCard } from '../components/cards/SportRecommendationCard';
import { StatusBadge } from '../components/cards/StatusBadge';
import {
  AnimatedCounter,
  AnimatedProgressRing,
  CategoryBreakdownChart,
} from '../components/charts/AnimatedMetrics';
import { ProgressChart } from '../components/charts/ProgressChart';
import { StateBanner } from '../components/common/StateBanner';
import { Hero3DStage } from '../components/hero/Hero3DStage';
import {
  ScrollIndicator,
  StaggerContainer,
  StaggerItem,
} from '../components/motion/MotionPrimitives';
import { BENCHMARK_DISCLAIMER } from '../config/benchmarks';
import { computeCategoryScores, computeOverallFitnessIndex } from '../engine/scoring';
import { recommendSports } from '../engine/sportRecommender';
import { generateTrainingPlan } from '../engine/trainingPlanner';
import { exportStoreJson, parseImportedStoreJson } from '../services/storageService';
import { AthleteIQStoreV1, FacilitatorSettings, RawAssessmentMetrics } from '../types/athlete';
import { PageId } from '../types/navigation';

interface DashboardPageProps {
  store: AthleteIQStoreV1;
  onNavigate: (page: PageId, presetTest?: 'squat' | 'situp' | 'jump' | 'sprint') => void;
  onImportStore: (next: AthleteIQStoreV1) => void;
  onToggleCoachSharing: (athleteId: string, shared: boolean) => void;
  onUpdateFacilitator: (settings: FacilitatorSettings) => void;
  onSelectActiveAthlete: (athleteId: string) => void;
  onRespondInvitation: (inviteId: string, decision: 'ACCEPTED' | 'REJECTED') => void;
}

type ProgressMetricKey = 'squat' | 'situp' | 'jump' | 'sprint';

const WEEKLY_STORAGE_PREFIX = 'athlete_iq_weekly_days_v1_';

function loadCompletedTrainingDays(athleteId: string | null): number[] {
  if (!athleteId) return [];
  try {
    const raw = localStorage.getItem(`${WEEKLY_STORAGE_PREFIX}${athleteId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((d): d is number => typeof d === 'number' && d >= 1 && d <= 7)
      : [];
  } catch {
    return [];
  }
}

export function DashboardPage({
  store,
  onNavigate,
  onImportStore,
  onToggleCoachSharing,
  onUpdateFacilitator,
  onSelectActiveAthlete,
  onRespondInvitation,
}: DashboardPageProps) {
  const reduced = useReducedMotion();
  const [chartMetric, setChartMetric] = useState<ProgressMetricKey>('squat');

  const activeAthlete = store.athletes.find((a) => a.id === store.activeAthleteId) ?? null;
  const [completedDays, setCompletedDays] = useState<number[]>(() =>
    loadCompletedTrainingDays(activeAthlete?.id ?? null)
  );

  useEffect(() => {
    setCompletedDays(loadCompletedTrainingDays(activeAthlete?.id ?? null));
  }, [activeAthlete?.id]);

  const toggleTrainingDay = (day: number) => {
    if (!activeAthlete) return;
    setCompletedDays((prev) => {
      const next = prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day].sort((a, b) => a - b);
      try {
        localStorage.setItem(`${WEEKLY_STORAGE_PREFIX}${activeAthlete.id}`, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues on prototype helper state
      }
      return next;
    });
  };

  const athleteAssessments = activeAthlete
    ? store.assessments.filter((r) => r.athleteId === activeAthlete.id)
    : [];
  const sortedAssessmentsDesc = [...athleteAssessments].sort((a, b) =>
    b.timestamp.localeCompare(a.timestamp)
  );
  const athleteInvitations = activeAthlete
    ? store.trialInvitations.filter((inv) => inv.athleteId === activeAthlete.id)
    : [];

  const scores = activeAthlete
    ? computeCategoryScores(activeAthlete.ageCategory, athleteAssessments)
    : null;
  const fitnessIndex = scores ? computeOverallFitnessIndex(scores) : null;
  const recommendations = scores ? recommendSports(scores) : [];
  const trainingPlan = scores ? generateTrainingPlan(scores) : [];

  const facilitator = store.facilitatorMode ?? {
    enabled: false,
    facilitatorName: '',
    centerName: '',
  };

  const latestRaw: Partial<Record<'squat' | 'situp' | 'jump' | 'sprint', RawAssessmentMetrics>> = {};
  for (const type of ['squat', 'situp', 'jump', 'sprint'] as const) {
    const match = sortedAssessmentsDesc.find((r) => r.testType === type);
    if (match) latestRaw[type] = match.rawMetrics;
  }

  const testedPillarsCount = new Set(athleteAssessments.map((a) => a.testType)).size;
  const avgReliability =
    athleteAssessments.length > 0
      ? Math.round(
          athleteAssessments.reduce((sum, r) => sum + r.reliability.index, 0) /
            athleteAssessments.length
        )
      : null;

  // Real Personal Records computed directly from stored assessments
  const bestSquats = athleteAssessments
    .filter((r) => r.testType === 'squat' && r.rawMetrics.validReps !== undefined)
    .reduce<number | null>((best, r) => Math.max(best ?? -1, r.rawMetrics.validReps ?? 0), null);
  const bestSitups = athleteAssessments
    .filter((r) => r.testType === 'situp' && r.rawMetrics.validReps !== undefined)
    .reduce<number | null>((best, r) => Math.max(best ?? -1, r.rawMetrics.validReps ?? 0), null);
  const bestJumpCm = athleteAssessments
    .filter((r) => r.testType === 'jump' && r.rawMetrics.jumpHeightCm !== undefined)
    .reduce<number | null>((best, r) => Math.max(best ?? -1, r.rawMetrics.jumpHeightCm ?? 0), null);
  const bestSprintMps = athleteAssessments
    .filter((r) => r.testType === 'sprint' && r.rawMetrics.avgSpeedMps !== undefined)
    .reduce<number | null>((best, r) => Math.max(best ?? -1, r.rawMetrics.avgSpeedMps ?? 0), null);

  const ascAssessments = [...athleteAssessments].sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp)
  );

  const chartSeriesByMetric: Record<
    ProgressMetricKey,
    { title: string; unit: string; color: string; points: { label: string; value: number }[] }
  > = {
    squat: {
      title: 'Valid Squats Over Time',
      unit: 'reps',
      color: '#21865B',
      points: ascAssessments
        .filter((r) => r.testType === 'squat' && r.rawMetrics.validReps !== undefined)
        .map((r) => ({
          label: new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          value: r.rawMetrics.validReps ?? 0,
        })),
    },
    situp: {
      title: 'Valid Sit-ups Over Time',
      unit: 'reps',
      color: '#A96712',
      points: ascAssessments
        .filter((r) => r.testType === 'situp' && r.rawMetrics.validReps !== undefined)
        .map((r) => ({
          label: new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          value: r.rawMetrics.validReps ?? 0,
        })),
    },
    jump: {
      title: 'Vertical Jump Height',
      unit: 'cm',
      color: '#21865B',
      points: ascAssessments
        .filter((r) => r.testType === 'jump' && r.rawMetrics.jumpHeightCm !== undefined)
        .map((r) => ({
          label: new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          value: r.rawMetrics.jumpHeightCm ?? 0,
        })),
    },
    sprint: {
      title: 'Short Sprint Velocity',
      unit: 'm/s',
      color: '#F15A36',
      points: ascAssessments
        .filter((r) => r.testType === 'sprint' && r.rawMetrics.avgSpeedMps !== undefined)
        .map((r) => ({
          label: new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          value: r.rawMetrics.avgSpeedMps ?? 0,
        })),
    },
  };

  const activeChart = chartSeriesByMetric[chartMetric];

  const previewAge = activeAthlete?.ageCategory ?? 'U16';
  const leaderboardPreview = store.athletes
    .filter((a) => a.ageCategory === previewAge)
    .map((a) => {
      const recs = store.assessments.filter((r) => r.athleteId === a.id);
      const cats = computeCategoryScores(a.ageCategory, recs);
      const idx = computeOverallFitnessIndex(cats) ?? 0;
      const squats = recs
        .filter((r) => r.testType === 'squat' && r.rawMetrics.validReps !== undefined)
        .sort((x, y) => x.timestamp.localeCompare(y.timestamp));
      const squatDelta =
        squats.length >= 2
          ? (squats[squats.length - 1].rawMetrics.validReps ?? 0) -
            (squats[0].rawMetrics.validReps ?? 0)
          : 0;
      return { athlete: a, index: idx, squatDelta };
    })
    .sort((a, b) => b.index - a.index)
    .slice(0, 3);

  const achievements: string[] = [];
  if (athleteAssessments.length > 0) achievements.push('First AI Assessment Completed');
  if (athleteAssessments.some((a) => a.testType === 'squat' && (a.rawMetrics.validReps ?? 0) >= 15)) {
    achievements.push('15+ Valid Squats Verified');
  }
  if (athleteAssessments.some((a) => a.integrity.status === 'VERIFIED_SESSION')) {
    achievements.push('Verified Continuous Camera Session');
  }
  if (testedPillarsCount === 4) {
    achievements.push('All 4 Fitness Pillars Tested');
  }

  const fourTests = [
    {
      id: 'squat' as const,
      title: 'Squat Assessment',
      pillar: 'Movement Control',
      mode: 'Live AI Camera',
      summary: 'Checks full depth & knee alignment, counting only complete squats.',
      page: '/athlete/assessments/live' as PageId,
      icon: Camera,
    },
    {
      id: 'situp' as const,
      title: 'Sit-up Assessment',
      pillar: 'Core Endurance',
      mode: 'Live / Video Side View',
      summary: 'Tracks torso lift and full return from shoulder-hip-knee angles.',
      page: '/athlete/assessments/live' as PageId,
      icon: Activity,
    },
    {
      id: 'jump' as const,
      title: 'Vertical Jump',
      pillar: 'Lower-Body Power',
      mode: 'Short Video Upload',
      summary: 'Estimates jump height in cm from flight time with uncertainty notes.',
      page: '/athlete/assessments/video' as PageId,
      icon: Video,
    },
    {
      id: 'sprint' as const,
      title: 'Short Sprint',
      pillar: 'Speed',
      mode: 'Short Video Upload',
      summary: 'Tracks hip midpoint crossing start/finish lines over your measured distance.',
      page: '/athlete/assessments/video' as PageId,
      icon: Video,
    },
  ];

  const handleExport = () => {
    const json = exportStoreJson(store);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `athlete-iq-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedStoreJson(text);
      onImportStore(imported);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to import JSON file.');
    }
    e.target.value = '';
  };

  const weeklyCompletionPct = Math.round((completedDays.length / 7) * 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 1. Athlete-First Landing Hero */}
      <section className="card hero-editorial">
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <span className="badge badge-coral" style={{ marginBottom: 10 }}>
              FOR RURAL &amp; GRASSROOTS ATHLETES
            </span>
            <h1 className="editorial-h1">YOUR TALENT DESERVES TO BE DISCOVERED.</h1>
            <p className="editorial-subtitle">
              Record camera-based AI fitness assessments on any laptop or phone — get instant form feedback, discover your athletic strengths, and build your verified growth passport without needing trained coaches or lab equipment.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <motion.button
                className="btn btn-primary"
                whileHover={reduced ? undefined : { y: -1, scale: 1.01 }}
                whileTap={reduced ? undefined : { scale: 0.98 }}
                onClick={() => onNavigate('/athlete/assessments')}
              >
                <Camera size={17} /> Start My Assessment
              </motion.button>
              <button className="btn" onClick={() => onNavigate('/athlete/register')}>
                <Users size={16} /> Profile &amp; Register
              </button>
              <button className="btn" onClick={() => onNavigate('/athlete/results')}>
                <Award size={16} /> My Results
              </button>
            </div>
            <ScrollIndicator label="Explore 4-Pillar Assessments" targetId="four-tests" />
          </div>
        </div>

        <Hero3DStage
          badgeText="ATHLETE-FIRST 3D"
          statusText={fitnessIndex !== null ? `MY INDEX ${fitnessIndex}/100` : 'READY'}
          telemetryChips={[
            `${athleteAssessments.length} Tests Saved`,
            activeAthlete?.sharedWithCoaches ? 'Coach Sharing On' : 'Private Profile',
          ]}
        />
      </section>

      {/* 2. Active Athlete Profile + Animated KPI Counters */}
      {activeAthlete ? (
        <>
          <AthleteProfileCard
            athlete={activeAthlete}
            fitnessIndex={fitnessIndex}
            assessmentCount={athleteAssessments.length}
          />

          <section className="grid-4" aria-label="Key Athlete Analytics">
            <MetricCard
              label="Prototype Fitness Index"
              value={fitnessIndex ?? '—'}
              numericValue={fitnessIndex}
              suffix="/100"
              subtext={activeAthlete.isDemo ? 'Provisional · DEMO DATA' : 'Provisional age benchmark'}
              tone="green"
              whiteBg
            />
            <MetricCard
              label="Recorded Assessments"
              value={athleteAssessments.length}
              numericValue={athleteAssessments.length}
              subtext="Stored locally on this device"
              tone="coral"
              whiteBg
            />
            <MetricCard
              label="Pillars Tested"
              value={`${testedPillarsCount}/4`}
              numericValue={testedPillarsCount}
              suffix="/4"
              subtext="Squat · Sit-up · Jump · Sprint"
              tone="amber"
              whiteBg
            />
            <MetricCard
              label="Avg Tracking Reliability"
              value={avgReliability !== null ? `${avgReliability}%` : '—'}
              numericValue={avgReliability}
              suffix="%"
              subtext="Separate from performance"
              tone="default"
              whiteBg
            />
          </section>

          {/* 3. Animated Circular Fitness Ring + 4-Pillar Breakdown Visualizations */}
          {scores && (
            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">4-Pillar Performance Breakdown</h2>
                  <p className="muted" style={{ margin: '4px 0 0' }}>
                    Hover or focus any pillar bar for exact raw measurement and provisional benchmark details.
                  </p>
                </div>
                <span className="badge badge-neutral">{activeAthlete.ageCategory} Benchmarks</span>
              </div>

              <div className="fitness-overview-grid">
                <div className="fitness-ring-panel">
                  <AnimatedProgressRing
                    value={fitnessIndex}
                    size={132}
                    strokeWidth={11}
                    tone="green"
                    sublabel="FITNESS INDEX"
                  />
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {fitnessIndex === null
                      ? 'Complete a test to score'
                      : `${fitnessIndex} / 100 Overall`}
                  </div>
                  <span className="muted" style={{ fontSize: '0.74rem' }}>
                    {activeAthlete.isDemo ? 'DEMO PROFILE' : 'Real Device Profile'}
                  </span>
                </div>

                <CategoryBreakdownChart categories={scores} latestRaw={latestRaw} />
              </div>

              <div className="alert alert-info" style={{ marginTop: 14, fontSize: '0.8rem' }}>
                <span>{BENCHMARK_DISCLAIMER}</span>
              </div>
            </section>
          )}
        </>
      ) : (
        <StateBanner
          variant="empty"
          title="Create your athlete profile to get started"
          message="Register with your age category and district to save assessments and track progress."
          action={
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('/athlete/register')}>
              Register Now
            </button>
          }
        />
      )}

      {/* 4. Personal Records + Dynamic Weekly Training Indicator */}
      {activeAthlete && (
        <section className="grid-2">
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Personal Records</h3>
                <span className="muted" style={{ fontSize: '0.8rem' }}>
                  Best verified raw values recorded so far
                </span>
              </div>
              <Medal size={18} color="var(--action-coral)" />
            </div>

            <div className="grid-2" style={{ gap: 10 }}>
              <div className="metric-tile">
                <span className="metric-label">Best Squats</span>
                <span className="metric-value green" style={{ fontSize: '1.45rem' }}>
                  <AnimatedCounter value={bestSquats} suffix=" reps" fallback="Not recorded" />
                </span>
                <span className="muted">Complete full-depth reps</span>
              </div>
              <div className="metric-tile">
                <span className="metric-label">Best Sit-ups</span>
                <span className="metric-value amber" style={{ fontSize: '1.45rem' }}>
                  <AnimatedCounter value={bestSitups} suffix=" reps" fallback="Not recorded" />
                </span>
                <span className="muted">Verified torso lifts</span>
              </div>
              <div className="metric-tile">
                <span className="metric-label">Best Vertical Jump</span>
                <span className="metric-value green" style={{ fontSize: '1.45rem' }}>
                  <AnimatedCounter
                    value={bestJumpCm}
                    decimals={1}
                    suffix=" cm"
                    fallback="Not recorded"
                  />
                </span>
                <span className="muted">Estimated via h = gT²/8</span>
              </div>
              <div className="metric-tile">
                <span className="metric-label">Fastest Sprint</span>
                <span className="metric-value coral" style={{ fontSize: '1.45rem' }}>
                  <AnimatedCounter
                    value={bestSprintMps}
                    decimals={2}
                    suffix=" m/s"
                    fallback="Not recorded"
                  />
                </span>
                <span className="muted">Average course velocity</span>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">My Training Roadmap &amp; Weekly Check-in</h3>
                <span className="muted" style={{ fontSize: '0.8rem' }}>
                  Mark completed days from your 7-day plan
                </span>
              </div>
              <button className="btn btn-sm" onClick={() => onNavigate('/athlete/training')}>
                <Compass size={14} /> Full 7-Day Plan
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem' }}>
                  <Flame size={16} color="var(--action-coral)" />
                  <AnimatedCounter value={completedDays.length} suffix=" / 7 days completed" />
                </span>
                <span className="badge badge-green">
                  <AnimatedCounter value={weeklyCompletionPct} suffix="%" />
                </span>
              </div>

              <div className="progress-bar-track" aria-hidden="true">
                <motion.div
                  className="progress-bar-fill"
                  initial={reduced ? { width: `${weeklyCompletionPct}%` } : { width: '0%' }}
                  animate={{ width: `${weeklyCompletionPct}%` }}
                  transition={{ duration: reduced ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>

              <div className="weekly-day-pills" role="group" aria-label="7-day weekly training completion">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                  const done = completedDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      className={`weekly-day-pill ${done ? 'done' : ''}`}
                      aria-pressed={done}
                      onClick={() => toggleTrainingDay(day)}
                    >
                      {done && <Check size={13} />} D{day}
                    </button>
                  );
                })}
              </div>

              {trainingPlan.length > 0 ? (
                <div className="metric-tile" style={{ marginTop: 2 }}>
                  <span className="badge badge-coral" style={{ width: 'fit-content' }}>
                    Day 1 · {trainingPlan[0].focus}
                  </span>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: '0.84rem' }}>
                    {trainingPlan[0].exercises.slice(0, 3).map((ex, i) => (
                      <li key={i}>
                        <strong>{ex.name}</strong> — {ex.sets} × {ex.repsOrDuration}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="muted" style={{ margin: 0 }}>
                  Complete an assessment to personalize your 7-day plan.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 5. Four Fitness Tests Overview */}
      <section id="four-tests" className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">How Athlete IQ Works — Four Camera-Based Fitness Tests</h2>
            <p className="muted" style={{ margin: '4px 0 0' }}>
              Complete these four tests independently at your school, ground, or home using real MediaPipe pose tracking.
            </p>
          </div>
          <button className="btn btn-sm" onClick={() => onNavigate('/athlete/assessments')}>
            View Instructions
          </button>
        </div>

        <StaggerContainer className="grid-4">
          {fourTests.map((t) => {
            const Icon = t.icon;
            return (
              <StaggerItem key={t.id}>
                <div
                  className="metric-tile white"
                  style={{ justifyContent: 'space-between', gap: 10, height: '100%' }}
                >
                  <div>
                    <span className="badge badge-neutral" style={{ marginBottom: 6 }}>
                      {t.pillar}
                    </span>
                    <strong style={{ display: 'block', fontSize: '0.96rem' }}>{t.title}</strong>
                    <span className="muted" style={{ fontSize: '0.82rem', display: 'block', marginTop: 4 }}>
                      {t.summary}
                    </span>
                  </div>
                  <button
                    className="btn btn-sm btn-primary"
                    style={{ width: '100%' }}
                    onClick={() => onNavigate(t.page, t.id)}
                  >
                    <Icon size={14} /> {t.mode}
                  </button>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      {/* 6. Interactive Progress Graph + Animated Recent Assessment Cards */}
      <section className="grid-2">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="metric-tabs" role="tablist" aria-label="Select progress metric">
            {(
              [
                { id: 'squat', label: 'Squats' },
                { id: 'situp', label: 'Sit-ups' },
                { id: 'jump', label: 'Vertical Jump' },
                { id: 'sprint', label: 'Short Sprint' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={chartMetric === tab.id}
                className={`metric-tab-btn ${chartMetric === tab.id ? 'active' : ''}`}
                onClick={() => setChartMetric(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <ProgressChart
            title={activeChart.title}
            unit={activeChart.unit}
            points={activeChart.points}
            color={activeChart.color}
          />
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Assessments</h3>
            <button className="btn btn-sm" onClick={() => onNavigate('/athlete/results')}>
              Full Scorecard
            </button>
          </div>
          {sortedAssessmentsDesc.length === 0 ? (
            <StateBanner
              variant="empty"
              title="No tests recorded yet"
              message="Start your first assessment above to see your measurements and AI feedback here."
            />
          ) : (
            <StaggerContainer className="assessment-mini-list">
              {sortedAssessmentsDesc.slice(0, 4).map((r) => (
                <StaggerItem key={r.id}>
                  <div className="assessment-mini-card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong style={{ textTransform: 'uppercase', fontSize: '0.88rem' }}>
                          {r.testType}
                        </strong>
                        <span className="muted" style={{ fontSize: '0.78rem', marginLeft: 8 }}>
                          {new Date(r.timestamp).toLocaleDateString()} ·{' '}
                          {r.inputMode === 'live_webcam' ? 'Live Camera' : 'Video Upload'}
                        </span>
                      </div>
                      <StatusBadge status={r.integrity.status} />
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        flexWrap: 'wrap',
                        fontSize: '0.86rem',
                      }}
                    >
                      <span>
                        {r.testType === 'squat' &&
                          `${r.rawMetrics.validReps} valid / ${r.rawMetrics.invalidReps ?? 0} invalid`}
                        {r.testType === 'situp' &&
                          `${r.rawMetrics.validReps} valid / ${r.rawMetrics.invalidReps ?? 0} invalid`}
                        {r.testType === 'jump' && `${r.rawMetrics.jumpHeightCm ?? '—'} cm`}
                        {r.testType === 'sprint' && `${r.rawMetrics.avgSpeedMps ?? '—'} m/s`}
                      </span>
                      <span className="muted" style={{ fontSize: '0.78rem' }}>
                        Reliability: <strong>{r.reliability.index}/100</strong> ({r.reliability.tier})
                      </span>
                    </div>

                    <div className="progress-bar-track" style={{ height: 5 }} aria-hidden="true">
                      <motion.div
                        className="progress-bar-fill"
                        style={{
                          background:
                            r.reliability.tier === 'HIGH'
                              ? 'var(--perf-green)'
                              : r.reliability.tier === 'MODERATE'
                                ? 'var(--warn-amber)'
                                : 'var(--error-red)',
                        }}
                        initial={
                          reduced ? { width: `${r.reliability.index}%` } : { width: '0%' }
                        }
                        animate={{ width: `${r.reliability.index}%` }}
                        transition={{ duration: reduced ? 0 : 0.6 }}
                      />
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </div>
      </section>

      {/* 7. Illustrated Sport Matches + My Growth Passport & Coach Sharing */}
      <section className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">My Sport Matches</h3>
            <span className="badge badge-neutral">Explainable Rules</span>
          </div>
          {recommendations.length === 0 ? (
            <StateBanner
              variant="empty"
              title="Insufficient data for sport matching"
              message="Complete at least one assessment to see sports that match your strengths."
            />
          ) : (
            <StaggerContainer style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recommendations.slice(0, 2).map((rec) => (
                <StaggerItem key={rec.sport}>
                  <SportRecommendationCard recommendation={rec} />
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </div>

        {activeAthlete && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">My Growth Passport</h3>
                <button className="btn btn-sm" onClick={() => onNavigate('/athlete/passport')}>
                  <QrCode size={14} /> Open Passport &amp; QR
                </button>
              </div>
              <p className="muted" style={{ marginTop: 0 }}>
                Your portable record of personal bests, past assessments, and sport matches. Shareable via QR only when you turn it on.
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className={`badge ${activeAthlete.isPublicPassport ? 'badge-green' : 'badge-neutral'}`}>
                  QR Sharing: {activeAthlete.isPublicPassport ? 'Enabled' : 'Private'}
                </span>
                <span className="badge badge-neutral">
                  Assessments Saved: {athleteAssessments.length}
                </span>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Share My Profile with a Coach</h3>
                <Share2 size={18} color="var(--action-coral)" />
              </div>
              <p className="muted" style={{ marginTop: 0 }}>
                Your profile and scores are private by default. Raw videos and personal contact details are never shared. Opt in below only if you want coaches/scouts to discover your verified scorecard.
              </p>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600, fontSize: '0.9rem' }}>
                <input
                  type="checkbox"
                  checked={Boolean(activeAthlete.sharedWithCoaches)}
                  onChange={(e) => onToggleCoachSharing(activeAthlete.id, e.target.checked)}
                />
                Voluntarily share my scorecard with Coach / Scout Discovery
              </label>
            </div>
          </div>
        )}
      </section>

      {/* 8. Physical Trial Invitations */}
      {activeAthlete && (
        <section
          id="trial-invitations"
          className="card"
          style={athleteInvitations.length > 0 ? { borderColor: 'var(--perf-green)' } : undefined}
        >
          <div className="card-header">
            <h3 className="card-title">My Physical Trial Invitations ({athleteInvitations.length})</h3>
            <span className={`badge ${athleteInvitations.length > 0 ? 'badge-green' : 'badge-neutral'}`}>
              {athleteInvitations.length > 0 ? 'Coach Invitation Received' : 'No Invitations Yet'}
            </span>
          </div>
          {athleteInvitations.length === 0 ? (
            <StateBanner
              variant="empty"
              title="No physical trial invitations yet"
              message="When you share your scorecard with coaches and a coach sends you a trial invitation, it will appear here so you can confirm or decline."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Invited By</th>
                    <th>Venue</th>
                    <th>Date</th>
                    <th>Notes</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {athleteInvitations.map((inv) => (
                    <tr key={inv.id}>
                      <td><strong>{inv.coachName ?? 'Scout / Coach'}</strong></td>
                      <td>{inv.venue}</td>
                      <td>{inv.date}</td>
                      <td>{inv.notes}</td>
                      <td>
                        <span
                          className={`badge ${
                            inv.status === 'ACCEPTED'
                              ? 'badge-green'
                              : inv.status === 'REJECTED'
                                ? 'badge-red'
                                : 'badge-amber'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td>
                        {inv.status === 'INVITED' ? (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              className="btn btn-sm btn-green"
                              onClick={() => onRespondInvitation(inv.id, 'ACCEPTED')}
                            >
                              Accept
                            </button>
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={() => onRespondInvitation(inv.id, 'REJECTED')}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="muted" style={{ fontWeight: 600 }}>
                            Final: {inv.status === 'ACCEPTED' ? 'Accepted' : 'Rejected'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* 9. Challenges & Leaderboard Preview + Achievements + Facilitator + Offline Backup */}
      <section className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Challenges &amp; Leaderboard ({previewAge})</h3>
            <button className="btn btn-sm" onClick={() => onNavigate('/athlete/leaderboard')}>
              <Trophy size={14} /> Full Board
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Athlete</th>
                  <th>District</th>
                  <th>Index</th>
                  <th>Gain</th>
                </tr>
              </thead>
              <tbody>
                {leaderboardPreview.map((row, idx) => (
                  <LeaderboardRow
                    key={row.athlete.id}
                    rank={idx + 1}
                    athlete={row.athlete}
                    index={row.index}
                    squatDelta={row.squatDelta}
                    compact
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">My Achievements</h3>
              <Award size={18} color="var(--perf-green)" />
            </div>
            {achievements.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                Complete verified assessments to unlock your training milestones.
              </p>
            ) : (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {achievements.map((a, idx) => (
                  <motion.span
                    key={a}
                    className="badge badge-green"
                    initial={reduced ? false : { opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: reduced ? 0 : 0.25, delay: reduced ? 0 : idx * 0.06 }}
                  >
                    <Award size={12} /> {a}
                  </motion.span>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Offline Backup &amp; Privacy</h3>
              <ShieldCheck size={18} color="var(--perf-green)" />
            </div>
            <p className="muted" style={{ marginTop: 0 }}>
              Profiles stay private on this device unless you opt in. Raw video is never saved to LocalStorage.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn" onClick={handleExport}>
                <Download size={16} /> Export JSON
              </button>
              <label className="btn" style={{ cursor: 'pointer' }}>
                <Upload size={16} /> Import JSON
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImport}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Optional Supporting Role: PE Teacher / Community Facilitator (Shared Device) */}
      <section className="card-muted">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <strong style={{ fontSize: '0.92rem' }}>
              Optional: PE Teacher / Community Facilitator Mode (Shared Device)
            </strong>
            <div className="muted" style={{ fontSize: '0.82rem' }}>
              Helping multiple athletes on one school laptop? Turn this on to quickly switch or register players while keeping each athlete as the person assessed.
            </div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: '0.88rem' }}>
            <input
              type="checkbox"
              checked={facilitator.enabled}
              onChange={(e) =>
                onUpdateFacilitator({ ...facilitator, enabled: e.target.checked })
              }
            />
            Enable Facilitator Helper
          </label>
        </div>

        {facilitator.enabled && (
          <div className="form-grid" style={{ marginTop: 12 }}>
            <div className="field">
              <label htmlFor="fac-name">Facilitator / PE Teacher Name (Optional)</label>
              <input
                id="fac-name"
                className="input"
                placeholder="e.g., Meena R. (PE Teacher)"
                value={facilitator.facilitatorName}
                onChange={(e) =>
                  onUpdateFacilitator({ ...facilitator, facilitatorName: e.target.value })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="fac-center">School / Community Centre</label>
              <input
                id="fac-center"
                className="input"
                placeholder="e.g., Panchayat Union Middle School"
                value={facilitator.centerName}
                onChange={(e) =>
                  onUpdateFacilitator({ ...facilitator, centerName: e.target.value })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="fac-athlete">Switch Athlete Being Assessed</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <select
                  id="fac-athlete"
                  className="select"
                  value={store.activeAthleteId ?? ''}
                  onChange={(e) => onSelectActiveAthlete(e.target.value)}
                >
                  {store.athletes.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.displayName} ({a.ageCategory})
                    </option>
                  ))}
                </select>
                <button className="btn btn-sm" onClick={() => onNavigate('/athlete/register')}>
                  <UserCheck size={14} /> Add
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
