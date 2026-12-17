import {
  Activity,
  Award,
  Camera,
  Compass,
  Download,
  QrCode,
  Share2,
  ShieldCheck,
  Trophy,
  Upload,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';
import { ChangeEvent } from 'react';
import { AthleteProfileCard } from '../components/cards/AthleteProfileCard';
import { LeaderboardRow } from '../components/cards/LeaderboardRow';
import { MetricCard } from '../components/cards/MetricCard';
import { SportRecommendationCard } from '../components/cards/SportRecommendationCard';
import { StatusBadge } from '../components/cards/StatusBadge';
import { ProgressChart } from '../components/charts/ProgressChart';
import { StateBanner } from '../components/common/StateBanner';
import { computeCategoryScores, computeOverallFitnessIndex } from '../engine/scoring';
import { recommendSports } from '../engine/sportRecommender';
import { generateTrainingPlan } from '../engine/trainingPlanner';
import { exportStoreJson, parseImportedStoreJson } from '../services/storageService';
import { AthleteIQStoreV1, FacilitatorSettings } from '../types/athlete';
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

export function DashboardPage({
  store,
  onNavigate,
  onImportStore,
  onToggleCoachSharing,
  onUpdateFacilitator,
  onSelectActiveAthlete,
  onRespondInvitation,
}: DashboardPageProps) {
  const activeAthlete = store.athletes.find((a) => a.id === store.activeAthleteId) ?? null;
  const athleteAssessments = activeAthlete
    ? store.assessments.filter((r) => r.athleteId === activeAthlete.id)
    : [];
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

  const squatPoints = [...athleteAssessments]
    .filter((r) => r.testType === 'squat' && r.rawMetrics.validReps !== undefined)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .map((r) => ({
      label: new Date(r.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      value: r.rawMetrics.validReps ?? 0,
    }));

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
  if (new Set(athleteAssessments.map((a) => a.testType)).size === 4) {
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 1. Athlete-First Landing Hero */}
      <section className="card hero-editorial">
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <span className="badge badge-coral" style={{ marginBottom: 10 }}>
              FOR RURAL &amp; GRASSROOTS ATHLETES
            </span>
            <h1 className="editorial-h1">Your Talent Deserves to Be Discovered.</h1>
            <p className="editorial-subtitle">
              Record camera-based AI fitness assessments on any laptop or phone — get instant form feedback, discover your athletic strengths, and build your verified growth passport without needing trained coaches or lab equipment.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => onNavigate('/athlete/assessments')}>
              <Camera size={17} /> Start My Assessment
            </button>
            <button className="btn" onClick={() => onNavigate('/athlete/register')}>
              <Users size={16} /> Profile &amp; Register
            </button>
            <button className="btn" onClick={() => onNavigate('/athlete/results')}>
              <Award size={16} /> My Results
            </button>
          </div>
        </div>

        <div className="hero-visual-placeholder" aria-hidden="true">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="badge badge-neutral">ATHLETE-FIRST AI</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '0.85rem', color: 'var(--perf-green)' }}>
              {fitnessIndex !== null ? `MY INDEX ${fitnessIndex}/100` : 'READY'}
            </span>
          </div>
          <div className="hero-track-lines">
            <div className="hero-track-bar" style={{ height: '42%' }} />
            <div className="hero-track-bar accent" style={{ height: '78%' }} />
            <div className="hero-track-bar green" style={{ height: '94%' }} />
            <div className="hero-track-bar" style={{ height: '60%' }} />
            <div className="hero-track-bar accent" style={{ height: '85%' }} />
          </div>
          <div className="muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
            Private by default · Coach sharing is always your choice
          </div>
        </div>
      </section>

      {/* Four Fitness Tests Overview */}
      <section className="card">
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

        <div className="grid-4">
          {fourTests.map((t) => {
            const Icon = t.icon;
            return (
              <div className="metric-tile white" key={t.id} style={{ justifyContent: 'space-between', gap: 10 }}>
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
            );
          })}
        </div>
      </section>

      {/* 2. Welcome / Active Athlete Profile + Optional Facilitator Mode */}
      {activeAthlete ? (
        <AthleteProfileCard
          athlete={activeAthlete}
          fitnessIndex={fitnessIndex}
          assessmentCount={athleteAssessments.length}
        />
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

      {/* My Fitness Results: 4-Pillar Breakdown */}
      {scores && (
        <section className="grid-4">
          <MetricCard
            label="My Movement Control"
            value={scores.movementControl !== null ? `${scores.movementControl}` : '—'}
            subtext="Squat depth & form"
            tone="green"
            whiteBg
          />
          <MetricCard
            label="My Core Endurance"
            value={scores.coreEndurance !== null ? `${scores.coreEndurance}` : '—'}
            subtext="Sit-up repetitions"
            tone="amber"
            whiteBg
          />
          <MetricCard
            label="My Lower-Body Power"
            value={scores.lowerBodyPower !== null ? `${scores.lowerBodyPower}` : '—'}
            subtext="Vertical jump estimate"
            tone="green"
            whiteBg
          />
          <MetricCard
            label="My Speed"
            value={scores.speed !== null ? `${scores.speed}` : '—'}
            subtext="Short sprint velocity"
            tone="coral"
            whiteBg
          />
        </section>
      )}

      {/* My Growth Passport + Share My Profile with a Coach */}
      {activeAthlete && (
        <section className="grid-2">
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
        </section>
      )}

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

      {/* My Progress Chart + My Fitness Results Table */}
      <section className="grid-2">
        <ProgressChart
          title="My Progress (Squats Over Time)"
          unit="reps"
          points={squatPoints}
          color="#21865B"
        />

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">My Fitness Results</h3>
            <button className="btn btn-sm" onClick={() => onNavigate('/athlete/results')}>
              Full Scorecard
            </button>
          </div>
          {athleteAssessments.length === 0 ? (
            <StateBanner
              variant="empty"
              title="No tests recorded yet"
              message="Start your first assessment above to see your measurements and AI feedback here."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Test</th>
                    <th>Result</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {athleteAssessments.slice(0, 4).map((r) => (
                    <tr key={r.id}>
                      <td style={{ textTransform: 'uppercase', fontWeight: 700 }}>{r.testType}</td>
                      <td>
                        {r.testType === 'squat' && `${r.rawMetrics.validReps} valid / ${r.rawMetrics.invalidReps ?? 0} invalid`}
                        {r.testType === 'situp' && `${r.rawMetrics.validReps} valid / ${r.rawMetrics.invalidReps ?? 0} invalid`}
                        {r.testType === 'jump' && `${r.rawMetrics.jumpHeightCm ?? '—'} cm`}
                        {r.testType === 'sprint' && `${r.rawMetrics.avgSpeedMps ?? '—'} m/s`}
                      </td>
                      <td>
                        <StatusBadge status={r.integrity.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Suggested Sports + My Training Roadmap Preview */}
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recommendations.slice(0, 2).map((rec) => (
                <SportRecommendationCard key={rec.sport} recommendation={rec} />
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">My Training Roadmap</h3>
            <button className="btn btn-sm" onClick={() => onNavigate('/athlete/training')}>
              <Compass size={14} /> Full 7-Day Plan
            </button>
          </div>
          {trainingPlan.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="metric-tile">
                <span className="badge badge-coral" style={{ width: 'fit-content' }}>
                  Day 1 · {trainingPlan[0].focus}
                </span>
                <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: '0.86rem' }}>
                  {trainingPlan[0].exercises.map((ex, i) => (
                    <li key={i}>
                      <strong>{ex.name}</strong> — {ex.sets} × {ex.repsOrDuration}
                    </li>
                  ))}
                </ul>
              </div>
              <span className="muted" style={{ fontSize: '0.82rem' }}>
                {trainingPlan[0].notes}
              </span>
            </div>
          ) : (
            <p className="muted">Complete an assessment to personalize your 7-day plan.</p>
          )}
        </div>
      </section>

      {/* Challenges & Leaderboard Preview + Achievements + Offline Backup */}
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
                {achievements.map((a) => (
                  <span key={a} className="badge badge-green">
                    {a}
                  </span>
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
    </div>
  );
}
