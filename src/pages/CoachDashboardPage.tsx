import { CalendarPlus, Lock, MessageSquarePlus, Search, Shield, Users } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { FormEvent, useMemo, useState } from 'react';
import {
  getAuthorizedCoachAssessments,
  getAuthorizedSharedAthletes,
  hasPermission,
  RBAC_SECURITY_DISCLAIMER,
} from '../auth/rbac';
import { CoachShortlistCard } from '../components/cards/CoachShortlistCard';
import { MetricCard } from '../components/cards/MetricCard';
import { SportRecommendationCard } from '../components/cards/SportRecommendationCard';
import { StatusBadge } from '../components/cards/StatusBadge';
import { AnimatedProgressRing } from '../components/charts/AnimatedMetrics';
import { StateBanner } from '../components/common/StateBanner';
import { computeCategoryScores, computeOverallFitnessIndex } from '../engine/scoring';
import { recommendSports } from '../engine/sportRecommender';
import {
  AgeCategory,
  AthleteIQStoreV1,
  CoachNote,
  CoachProfile,
  TrialInvitation,
} from '../types/athlete';
import { CoachRoute } from '../types/navigation';

interface CoachDashboardPageProps {
  store: AthleteIQStoreV1;
  activeCoach: CoachProfile | null;
  activeRoute: CoachRoute;
  onNavigateCoach: (route: CoachRoute) => void;
  onToggleShortlist: (athleteId: string) => void;
  onInviteTrial: (invite: TrialInvitation) => void;
  onAddCoachNote: (note: CoachNote) => void;
}

export function CoachDashboardPage({
  store,
  activeCoach,
  activeRoute,
  onNavigateCoach,
  onToggleShortlist,
  onInviteTrial,
  onAddCoachNote,
}: CoachDashboardPageProps) {
  const reduced = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState('');
  const [ageFilter, setAgeFilter] = useState<'ALL' | AgeCategory>('ALL');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [minIndex, setMinIndex] = useState(0);

  // Enforce RBAC permission & consent filtering via central rbac module
  const sharedAthletes = useMemo(
    () => getAuthorizedSharedAthletes(store.authSession, store.athletes),
    [store.authSession, store.athletes]
  );

  const [inspectedAthleteId, setInspectedAthleteId] = useState<string>(sharedAthletes[0]?.id ?? '');
  const [compareAId, setCompareAId] = useState(sharedAthletes[0]?.id ?? '');
  const [compareBId, setCompareBId] = useState(sharedAthletes[1]?.id ?? '');

  const [noteText, setNoteText] = useState('');
  const [inviteAthleteId, setInviteAthleteId] = useState(sharedAthletes[0]?.id ?? '');
  const [venue, setVenue] = useState(
    activeCoach ? `${activeCoach.organization}, ${activeCoach.district}` : 'District Sports Stadium'
  );
  const [date, setDate] = useState('2027-01-15');
  const [notes, setNotes] = useState('Physical verification trial');
  const [inviteNotice, setInviteNotice] = useState<string | null>(null);

  const districts = useMemo(
    () => Array.from(new Set(sharedAthletes.map((a) => a.district))).sort(),
    [sharedAthletes]
  );

  const athleteRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sharedAthletes
      .filter((a) => ageFilter === 'ALL' || a.ageCategory === ageFilter)
      .filter((a) => districtFilter === 'ALL' || a.district === districtFilter)
      .filter(
        (a) =>
          !q ||
          a.displayName.toLowerCase().includes(q) ||
          a.id.toLowerCase().includes(q) ||
          a.schoolOrCollege.toLowerCase().includes(q)
      )
      .map((a) => {
        const recs = getAuthorizedCoachAssessments(store.authSession, a, store.assessments);
        const cats = computeCategoryScores(a.ageCategory, recs);
        const index = computeOverallFitnessIndex(cats) ?? 0;
        return {
          athlete: a,
          recs,
          cats,
          index,
          assessmentCount: recs.length,
          shortlisted: store.shortlistedAthleteIds.includes(a.id),
        };
      })
      .filter((r) => r.index >= minIndex)
      .sort((a, b) => b.index - a.index);
  }, [
    sharedAthletes,
    store.authSession,
    store.assessments,
    store.shortlistedAthleteIds,
    searchQuery,
    ageFilter,
    districtFilter,
    minIndex,
  ]);

  const shortlistedRows = useMemo(
    () => athleteRows.filter((r) => r.shortlisted),
    [athleteRows]
  );

  const inspectedRow =
    athleteRows.find((r) => r.athlete.id === inspectedAthleteId) ?? athleteRows[0] ?? null;
  const inspectedRecs = inspectedRow ? recommendSports(inspectedRow.cats) : [];
  const inspectedNotes = inspectedRow
    ? store.coachNotes.filter((n) => n.athleteId === inspectedRow.athlete.id)
    : [];

  const compareA = athleteRows.find((r) => r.athlete.id === compareAId) ?? athleteRows[0];
  const compareB = athleteRows.find((r) => r.athlete.id === compareBId) ?? athleteRows[1];

  const handleSaveNote = (e: FormEvent) => {
    e.preventDefault();
    if (!inspectedRow || !noteText.trim() || !hasPermission(store.authSession, 'coach:notes')) return;
    onAddCoachNote({
      id: `NOTE-${Date.now()}`,
      athleteId: inspectedRow.athlete.id,
      coachId: activeCoach?.id ?? 'DEMO-COACH',
      coachName: activeCoach?.displayName ?? 'Coach',
      note: noteText.trim(),
      createdAt: new Date().toISOString(),
    });
    setNoteText('');
  };

  const handleInvite = (e: FormEvent) => {
    e.preventDefault();
    if (!hasPermission(store.authSession, 'coach:invitations')) return;
    const targetId = inviteAthleteId || sharedAthletes[0]?.id;
    if (!targetId || !venue.trim() || !date) return;
    const targetAthlete = sharedAthletes.find((a) => a.id === targetId);
    onInviteTrial({
      id: `INV-${Date.now()}`,
      athleteId: targetId,
      coachId: activeCoach?.id,
      coachName: activeCoach?.displayName ?? 'Demo Coach',
      venue: venue.trim(),
      date,
      notes: notes.trim(),
      status: 'INVITED',
      createdAt: new Date().toISOString(),
    });
    setInviteNotice(
      `Trial invitation sent to ${targetAthlete?.displayName ?? targetId}. Only the athlete can Accept or Reject.`
    );
  };

  const guardianBadge = (a: { ageCategory: string; guardianConsentGiven?: boolean }) => {
    if (a.ageCategory === 'OPEN') {
      return <span className="badge badge-neutral">19+ Self-Consent</span>;
    }
    return a.guardianConsentGiven ? (
      <span className="badge badge-green">Guardian Consent Verified</span>
    ) : (
      <span className="badge badge-amber">Guardian Consent Pending</span>
    );
  };

  const pageHeading =
    activeRoute === '/coach/dashboard'
      ? 'Coach & Scout Dashboard'
      : activeRoute === '/coach/discover'
        ? 'Discover Shared Athletes'
        : activeRoute === '/coach/compare'
          ? 'Compare Athletes'
          : activeRoute === '/coach/shortlisted'
            ? 'Shortlisted Prospects'
            : 'Physical Trial Invitations';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <span className="badge badge-green" style={{ marginBottom: 8 }}>
          COACH RBAC SESSION &middot; {activeRoute}
        </span>
        <h1 className="editorial-h1">{pageHeading}</h1>
        <p className="editorial-subtitle">
          Authorized access to voluntarily shared athlete profiles only. Private athlete records, contact details, and raw videos are never exposed.
        </p>
      </div>

      {/* Coach Identity & Privacy Guard Notice */}
      {activeCoach && (
        <div className="card" style={{ borderColor: 'var(--perf-green)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="badge badge-green">
                <Shield size={13} /> {activeCoach.role.replace('_', ' ')}
              </span>
              <strong>{activeCoach.displayName}</strong>
              <span className="muted">
                ({activeCoach.id}) &middot; {activeCoach.organization} &middot; {activeCoach.district}
              </span>
              {activeCoach.isDemo && <span className="badge badge-demo">DEMO ACCOUNT</span>}
            </div>
            <span className="badge badge-neutral">
              Authorized Profiles: {sharedAthletes.length} of {store.athletes.length}
            </span>
          </div>
        </div>
      )}

      <div className="alert alert-info">
        <Lock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <span>
          <strong>Privacy &amp; RBAC Active:</strong> {sharedAthletes.length} of {store.athletes.length} athlete profiles have opted in to coach sharing. {RBAC_SECURITY_DISCLAIMER}
        </span>
      </div>

      {/* /coach/dashboard Overview */}
      {activeRoute === '/coach/dashboard' && (
        <>
          <section className="grid-4">
            <MetricCard
              label="Shared Athletes"
              value={sharedAthletes.length}
              numericValue={sharedAthletes.length}
              subtext={`${store.athletes.length - sharedAthletes.length} kept private`}
              tone="green"
              whiteBg
            />
            <MetricCard
              label="Shortlisted"
              value={store.shortlistedAthleteIds.length}
              numericValue={store.shortlistedAthleteIds.length}
              subtext="Selected for follow-up"
              tone="coral"
              whiteBg
            />
            <MetricCard
              label="Invitations Sent"
              value={store.trialInvitations.length}
              numericValue={store.trialInvitations.length}
              subtext={`${store.trialInvitations.filter((i) => i.status === 'ACCEPTED').length} accepted`}
              tone="green"
              whiteBg
            />
            <MetricCard
              label="Coach Notes"
              value={store.coachNotes.length}
              numericValue={store.coachNotes.length}
              subtext="Saved evaluations"
              whiteBg
            />
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Coach Quick Actions</h2>
              <Users size={18} color="var(--perf-green)" />
            </div>
            <div className="grid-4">
              <button className="btn btn-primary" onClick={() => onNavigateCoach('/coach/discover')}>
                Discover Athletes
              </button>
              <button className="btn" onClick={() => onNavigateCoach('/coach/compare')}>
                Compare Athletes
              </button>
              <button className="btn" onClick={() => onNavigateCoach('/coach/shortlisted')}>
                Shortlisted ({store.shortlistedAthleteIds.length})
              </button>
              <button className="btn" onClick={() => onNavigateCoach('/coach/invitations')}>
                Trial Invitations
              </button>
            </div>
          </section>
        </>
      )}

      {/* /coach/discover (also accessible table) */}
      {(activeRoute === '/coach/discover' || activeRoute === '/coach/dashboard') && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Shared Athlete Discovery</h2>
            <span className="badge badge-neutral">Shared Profiles Only</span>
          </div>

          <div className="form-grid" style={{ marginBottom: 14 }}>
            <div className="field">
              <label htmlFor="c-search">Search Shared Athletes</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Search size={15} style={{ position: 'absolute', left: 10, color: 'var(--text-secondary)' }} />
                <input
                  id="c-search"
                  className="input"
                  style={{ paddingLeft: 32 }}
                  placeholder="Name, ID, or school..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="c-age">Age Category</label>
              <select
                id="c-age"
                className="select"
                value={ageFilter}
                onChange={(e) => setAgeFilter(e.target.value as 'ALL' | AgeCategory)}
              >
                <option value="ALL">All Categories</option>
                <option value="U14">U14</option>
                <option value="U16">U16</option>
                <option value="U19">U19</option>
                <option value="OPEN">OPEN</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="c-dist">District</label>
              <select
                id="c-dist"
                className="select"
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
              >
                <option value="ALL">All Districts</option>
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="c-min">Minimum Fitness Index ({minIndex})</label>
              <input
                id="c-min"
                type="range"
                min={0}
                max={100}
                value={minIndex}
                onChange={(e) => setMinIndex(Number(e.target.value))}
              />
            </div>
          </div>

          {athleteRows.length === 0 ? (
            <StateBanner
              variant="empty"
              title="No shared athlete profiles match your filters"
              message="Only athletes who opted into coach sharing are visible here."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Athlete</th>
                    <th>Age</th>
                    <th>District</th>
                    <th>Speed</th>
                    <th>Power</th>
                    <th>Core</th>
                    <th>Control</th>
                    <th>Index</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {athleteRows.map((row) => (
                    <CoachShortlistCard
                      key={row.athlete.id}
                      athlete={row.athlete}
                      categories={row.cats}
                      index={row.index}
                      shortlisted={row.shortlisted}
                      isInspected={inspectedRow?.athlete.id === row.athlete.id}
                      onToggleShortlist={onToggleShortlist}
                      onInspect={(id) => {
                        setInspectedAthleteId(id);
                        if (activeRoute === '/coach/dashboard') {
                          onNavigateCoach('/coach/discover');
                        }
                      }}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* /coach/discover — Detailed Shared Profile Review & Coach Notes */}
      {activeRoute === '/coach/discover' && inspectedRow && (
        <motion.div
          key={inspectedRow.athlete.id}
          className="card"
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.25 }}
        >
          <div className="card-header">
            <div>
              <h3 className="card-title">Authorized Profile Review — {inspectedRow.athlete.displayName}</h3>
              <div className="muted" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 }}>
                <span>
                  {inspectedRow.athlete.id} &middot; {inspectedRow.athlete.ageCategory} &middot;{' '}
                  {inspectedRow.athlete.district} &middot; {inspectedRow.athlete.schoolOrCollege}
                </span>
                {guardianBadge(inspectedRow.athlete)}
              </div>
            </div>
            <AnimatedProgressRing
              value={inspectedRow.index}
              size={78}
              strokeWidth={7}
              tone="green"
              sublabel="INDEX"
            />
          </div>

          <div className="grid-2" style={{ marginBottom: 18 }}>
            <div>
              <h4 style={{ margin: '0 0 10px', fontSize: '0.92rem' }}>Assessment History (No Raw Video Exposed)</h4>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Test</th>
                      <th>Raw Result</th>
                      <th>Reliability</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inspectedRow.recs.map((r) => (
                      <tr key={r.id}>
                        <td style={{ textTransform: 'uppercase', fontWeight: 700 }}>{r.testType}</td>
                        <td>
                          {r.testType === 'squat' && `${r.rawMetrics.validReps} valid / ${r.rawMetrics.invalidReps ?? 0} invalid`}
                          {r.testType === 'situp' && `${r.rawMetrics.validReps} valid / ${r.rawMetrics.invalidReps ?? 0} invalid`}
                          {r.testType === 'jump' && `${r.rawMetrics.jumpHeightCm ?? '—'} cm`}
                          {r.testType === 'sprint' && `${r.rawMetrics.avgSpeedMps ?? '—'} m/s`}
                        </td>
                        <td>
                          <StatusBadge status={r.reliability.tier} label={`${r.reliability.index}/100`} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h4 style={{ margin: 0, fontSize: '0.92rem' }}>Explainable Sport Fit</h4>
              {inspectedRecs.slice(0, 2).map((rec) => (
                <SportRecommendationCard key={rec.sport} recommendation={rec} />
              ))}
            </div>
          </div>

          {/* Coach Review & Notes */}
          <form onSubmit={handleSaveNote} style={{ borderTop: '1px solid var(--border-soft)', paddingTop: 14 }}>
            <h4 style={{ margin: '0 0 8px', fontSize: '0.92rem' }}>Coach Review &amp; Notes</h4>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                className="input"
                style={{ flex: 1, minWidth: 220 }}
                placeholder={`Add scouting observation for ${inspectedRow.athlete.displayName}...`}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                aria-label="Coach observation note"
              />
              <button type="submit" className="btn btn-primary" disabled={!noteText.trim()}>
                <MessageSquarePlus size={16} /> Save Coach Note
              </button>
            </div>
            {inspectedNotes.length > 0 && (
              <ul style={{ margin: '12px 0 0', paddingLeft: 18, fontSize: '0.86rem' }}>
                {inspectedNotes.map((n) => (
                  <li key={n.id}>
                    <strong>{n.coachName}</strong> ({new Date(n.createdAt).toLocaleDateString()}): {n.note}
                  </li>
                ))}
              </ul>
            )}
          </form>
        </motion.div>
      )}

      {/* /coach/shortlisted */}
      {activeRoute === '/coach/shortlisted' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Shortlisted Athletes ({shortlistedRows.length})</h2>
          </div>
          {shortlistedRows.length === 0 ? (
            <StateBanner
              variant="empty"
              title="No athletes shortlisted yet"
              message="Open Discover Athletes to shortlist shared prospects."
              action={
                <button className="btn btn-primary btn-sm" onClick={() => onNavigateCoach('/coach/discover')}>
                  Discover Athletes
                </button>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Athlete</th>
                    <th>Age</th>
                    <th>District</th>
                    <th>Speed</th>
                    <th>Power</th>
                    <th>Core</th>
                    <th>Control</th>
                    <th>Index</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shortlistedRows.map((row) => (
                    <CoachShortlistCard
                      key={row.athlete.id}
                      athlete={row.athlete}
                      categories={row.cats}
                      index={row.index}
                      shortlisted={row.shortlisted}
                      onToggleShortlist={onToggleShortlist}
                      onInspect={(id) => {
                        setInspectedAthleteId(id);
                        onNavigateCoach('/coach/discover');
                      }}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* /coach/compare */}
      {activeRoute === '/coach/compare' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Side-by-Side Profile Comparison</h2>
            <span className="badge badge-neutral">Shared Scorecards Only</span>
          </div>
          {athleteRows.length < 2 || !compareA || !compareB ? (
            <StateBanner
              variant="empty"
              title="Need at least two shared athletes to compare"
              message="Only athletes who opted in to coach sharing can be compared."
            />
          ) : (
            <>
              <div className="form-grid" style={{ marginBottom: 14 }}>
                <div className="field">
                  <label htmlFor="cmp-a">Athlete A</label>
                  <select
                    id="cmp-a"
                    className="select"
                    value={compareA.athlete.id}
                    onChange={(e) => setCompareAId(e.target.value)}
                  >
                    {athleteRows.map((r) => (
                      <option key={r.athlete.id} value={r.athlete.id}>
                        {r.athlete.displayName} ({r.athlete.ageCategory})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="cmp-b">Athlete B</label>
                  <select
                    id="cmp-b"
                    className="select"
                    value={compareB.athlete.id}
                    onChange={(e) => setCompareBId(e.target.value)}
                  >
                    {athleteRows.map((r) => (
                      <option key={r.athlete.id} value={r.athlete.id}>
                        {r.athlete.displayName} ({r.athlete.ageCategory})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid-2" style={{ marginBottom: 18 }}>
                {[compareA, compareB].map((entry, idx) => (
                  <div className="metric-tile" key={`${idx}-${entry.athlete.id}`} style={{ gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <div>
                        <span
                          className={`badge ${idx === 0 ? 'badge-green' : 'badge-coral'}`}
                          style={{ marginBottom: 4 }}
                        >
                          Athlete {idx === 0 ? 'A' : 'B'}
                        </span>
                        <strong style={{ display: 'block', fontSize: '1.05rem' }}>{entry.athlete.displayName}</strong>
                        <span className="muted" style={{ fontSize: '0.8rem' }}>
                          {entry.athlete.ageCategory} &middot; {entry.athlete.district} &middot; {entry.assessmentCount} test(s)
                        </span>
                      </div>
                      <AnimatedProgressRing
                        value={entry.index}
                        size={74}
                        strokeWidth={7}
                        tone={idx === 0 ? 'green' : 'coral'}
                        sublabel="IDX"
                      />
                    </div>
                    {guardianBadge(entry.athlete)}
                  </div>
                ))}
              </div>

              {/* Animated Side-by-Side Pillar Comparison Chart */}
              <div className="category-chart-list">
                {(
                  [
                    { label: 'Fitness Index', a: compareA.index, b: compareB.index },
                    { label: 'Speed', a: compareA.cats.speed, b: compareB.cats.speed },
                    { label: 'Lower-Body Power', a: compareA.cats.lowerBodyPower, b: compareB.cats.lowerBodyPower },
                    { label: 'Core Endurance', a: compareA.cats.coreEndurance, b: compareB.cats.coreEndurance },
                    { label: 'Movement Control', a: compareA.cats.movementControl, b: compareB.cats.movementControl },
                  ] as { label: string; a: number | null; b: number | null }[]
                ).map((metric) => (
                  <div key={metric.label} className="compare-bar-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                      <strong style={{ fontSize: '0.9rem' }}>{metric.label}</strong>
                      <div style={{ display: 'flex', gap: 12, fontSize: '0.82rem', fontFamily: 'var(--font-mono)' }}>
                        <span style={{ color: 'var(--perf-green)', fontWeight: 700 }}>
                          {compareA.athlete.displayName}: {metric.a ?? 'Not tested'}
                        </span>
                        <span style={{ color: 'var(--action-coral)', fontWeight: 700 }}>
                          {compareB.athlete.displayName}: {metric.b ?? 'Not tested'}
                        </span>
                      </div>
                    </div>

                    <div className="compare-dual-bars">
                      <div className="category-bar-track" aria-hidden="true">
                        <motion.div
                          className="category-bar-fill"
                          style={{ backgroundColor: 'var(--perf-green)' }}
                          initial={reduced ? { width: `${metric.a ?? 0}%` } : { width: '0%' }}
                          animate={{ width: `${Math.min(100, Math.max(0, metric.a ?? 0))}%` }}
                          transition={{ duration: reduced ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                      <div className="category-bar-track" aria-hidden="true">
                        <motion.div
                          className="category-bar-fill"
                          style={{ backgroundColor: 'var(--action-coral)' }}
                          initial={reduced ? { width: `${metric.b ?? 0}%` } : { width: '0%' }}
                          animate={{ width: `${Math.min(100, Math.max(0, metric.b ?? 0))}%` }}
                          transition={{ duration: reduced ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* /coach/invitations */}
      {activeRoute === '/coach/invitations' && (
        <form className="card" onSubmit={handleInvite}>
          <div className="card-header">
            <h2 className="card-title">Physical Trial Invitations (Invite-Only)</h2>
            {activeCoach && (
              <span className="badge badge-green">Issuing as: {activeCoach.displayName}</span>
            )}
          </div>
          {sharedAthletes.length === 0 ? (
            <StateBanner
              variant="empty"
              title="No shared athletes available to invite"
              message="Only athletes who opt in to coach sharing can receive trial invitations."
            />
          ) : (
            <>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="inv-ath">Shared Athlete</label>
                  <select
                    id="inv-ath"
                    className="select"
                    value={inviteAthleteId || sharedAthletes[0].id}
                    onChange={(e) => setInviteAthleteId(e.target.value)}
                  >
                    {sharedAthletes.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.displayName} ({a.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="inv-venue">Trial Venue</label>
                  <input
                    id="inv-venue"
                    className="input"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="inv-date">Trial Date</label>
                  <input
                    id="inv-date"
                    type="date"
                    className="input"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="inv-notes">Notes</label>
                  <input
                    id="inv-notes"
                    className="input"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ marginTop: 14 }}>
                <button type="submit" className="btn btn-primary">
                  <CalendarPlus size={16} /> Send Trial Invitation
                </button>
              </div>
              {inviteNotice && (
                <div className="alert alert-success" style={{ marginTop: 12 }} role="status">
                  <span>{inviteNotice}</span>
                </div>
              )}
            </>
          )}

          {store.trialInvitations.length > 0 && (
            <div className="table-wrap" style={{ marginTop: 16 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Athlete ID</th>
                    <th>Invited By</th>
                    <th>Venue</th>
                    <th>Date</th>
                    <th>Athlete Decision (Read-Only)</th>
                  </tr>
                </thead>
                <tbody>
                  {store.trialInvitations.map((inv) => (
                    <tr key={inv.id}>
                      <td>{inv.athleteId}</td>
                      <td>{inv.coachName ?? 'Coach'}</td>
                      <td>{inv.venue}</td>
                      <td>{inv.date}</td>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
