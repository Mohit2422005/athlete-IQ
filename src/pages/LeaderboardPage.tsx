import { Crown, MapPin, Medal, TrendingUp, Trophy } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { LeaderboardRow } from '../components/cards/LeaderboardRow';
import { AnimatedCounter, AnimatedProgressRing } from '../components/charts/AnimatedMetrics';
import { computeCategoryScores, computeOverallFitnessIndex } from '../engine/scoring';
import { AgeCategory, AssessmentRecord, AthleteProfile } from '../types/athlete';

interface LeaderboardPageProps {
  athletes: AthleteProfile[];
  assessments: AssessmentRecord[];
}

export function LeaderboardPage({ athletes, assessments }: LeaderboardPageProps) {
  const reduced = useReducedMotion();
  const [ageFilter, setAgeFilter] = useState<AgeCategory>('U16');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [schoolFilter, setSchoolFilter] = useState('ALL');
  const [hoveredDistrict, setHoveredDistrict] = useState<string | null>(null);

  const districts = useMemo(
    () => Array.from(new Set(athletes.map((a) => a.district))).sort(),
    [athletes]
  );
  const schools = useMemo(
    () => Array.from(new Set(athletes.map((a) => a.schoolOrCollege))).sort(),
    [athletes]
  );

  // Compute all ranked athletes in the selected age group strictly by Fitness Index (no reordering!)
  const ageGroupRows = useMemo(() => {
    return athletes
      .filter((a) => a.ageCategory === ageFilter)
      .map((a) => {
        const recs = assessments.filter((r) => r.athleteId === a.id);
        const cats = computeCategoryScores(a.ageCategory, recs);
        const index = computeOverallFitnessIndex(cats) ?? 0;

        const squats = recs
          .filter((r) => r.testType === 'squat' && r.rawMetrics.validReps !== undefined)
          .sort((x, y) => x.timestamp.localeCompare(y.timestamp));
        const squatDelta =
          squats.length >= 2
            ? (squats[squats.length - 1].rawMetrics.validReps ?? 0) -
              (squats[0].rawMetrics.validReps ?? 0)
            : 0;

        return {
          athlete: a,
          index,
          squatDelta,
        };
      })
      .sort((a, b) => b.index - a.index || b.squatDelta - a.squatDelta);
  }, [athletes, assessments, ageFilter]);

  const rows = useMemo(() => {
    return ageGroupRows
      .filter((r) => districtFilter === 'ALL' || r.athlete.district === districtFilter)
      .filter((r) => schoolFilter === 'ALL' || r.athlete.schoolOrCollege === schoolFilter);
  }, [ageGroupRows, districtFilter, schoolFilter]);

  // District comparison summary within the selected age category
  const districtComparison = useMemo(() => {
    const map = new Map<string, { sum: number; count: number; top: number }>();
    for (const r of ageGroupRows) {
      const existing = map.get(r.athlete.district) ?? { sum: 0, count: 0, top: 0 };
      existing.sum += r.index;
      existing.count += 1;
      existing.top = Math.max(existing.top, r.index);
      map.set(r.athlete.district, existing);
    }
    return Array.from(map.entries())
      .map(([district, stats]) => ({
        district,
        avgIndex: Math.round(stats.sum / stats.count),
        count: stats.count,
        topIndex: stats.top,
      }))
      .sort((a, b) => b.avgIndex - a.avgIndex);
  }, [ageGroupRows]);

  const podiumRows = rows.slice(0, 3);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 className="editorial-h1">District &amp; College Leaderboard</h1>
        <p className="editorial-subtitle">
          Fair, age-category-isolated rankings across performance and personal improvement.
        </p>
      </div>

      {/* Animated Top-3 Podium (strictly reflects filtered ranking order) */}
      {podiumRows.length > 0 && (
        <section className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Trophy size={18} color="var(--action-coral)" />
              <h2 className="card-title">Top Performers ({ageFilter})</h2>
            </div>
            <span className="badge badge-demo">Sample profiles marked DEMO DATA</span>
          </div>

          <div className="grid-3">
            {podiumRows.map((row, idx) => {
              const rank = idx + 1;
              const tone = rank === 1 ? 'coral' : rank === 2 ? 'green' : 'amber';
              const badgeCls =
                rank === 1 ? 'badge-coral' : rank === 2 ? 'badge-green' : 'badge-amber';
              const identity =
                row.athlete.isPublicPassport || row.athlete.isDemo
                  ? row.athlete.displayName
                  : `Private Athlete (${row.athlete.id})`;

              return (
                <motion.div
                  key={`${row.athlete.id}-${ageFilter}-${districtFilter}-${schoolFilter}`}
                  className={`podium-card podium-rank-${rank}`}
                  initial={reduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: reduced ? 0 : 0.3,
                    delay: reduced ? 0 : idx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                        <span className={`badge ${badgeCls}`}>
                          {rank === 1 ? <Crown size={12} /> : rank === 2 ? <Trophy size={12} /> : <Medal size={12} />}
                          #{rank} Place
                        </span>
                        {row.athlete.isDemo && <span className="badge badge-demo">DEMO DATA</span>}
                      </div>
                      <strong style={{ fontSize: '1.05rem', display: 'block' }}>{identity}</strong>
                      <span className="muted" style={{ fontSize: '0.8rem', display: 'block', marginTop: 2 }}>
                        {row.athlete.district} &middot; {row.athlete.schoolOrCollege}
                      </span>
                    </div>

                    <AnimatedProgressRing
                      value={row.index}
                      size={74}
                      strokeWidth={7}
                      tone={tone}
                      sublabel="IDX"
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.82rem',
                      marginTop: 4,
                    }}
                  >
                    <span className="muted">Squat Gain</span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontWeight: 700,
                        color: row.squatDelta > 0 ? 'var(--perf-green)' : 'var(--text-secondary)',
                      }}
                    >
                      {row.squatDelta > 0 && <TrendingUp size={13} />}
                      {row.squatDelta > 0 ? `+${row.squatDelta} reps` : `${row.squatDelta} reps`}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
      )}

      {/* District Comparison Chart */}
      {districtComparison.length > 0 && (
        <section className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <MapPin size={18} color="var(--perf-green)" />
              <h2 className="card-title">District Comparison ({ageFilter})</h2>
            </div>
            <span className="muted" style={{ fontSize: '0.82rem' }}>
              Average Fitness Index by district within {ageFilter}
            </span>
          </div>

          <div className="category-chart-list">
            {districtComparison.map((d, i) => {
              const isSelected = districtFilter === d.district;
              const isHovered = hoveredDistrict === d.district;
              return (
                <div
                  key={`${ageFilter}-${d.district}`}
                  className={`category-bar-row ${isHovered || isSelected ? 'active' : ''}`}
                  tabIndex={0}
                  role="button"
                  aria-label={`Filter leaderboard to ${d.district} (Average Index ${d.avgIndex})`}
                  onClick={() =>
                    setDistrictFilter((curr) => (curr === d.district ? 'ALL' : d.district))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setDistrictFilter((curr) => (curr === d.district ? 'ALL' : d.district));
                    }
                  }}
                  onMouseEnter={() => setHoveredDistrict(d.district)}
                  onMouseLeave={() => setHoveredDistrict((c) => (c === d.district ? null : c))}
                  onFocus={() => setHoveredDistrict(d.district)}
                  onBlur={() => setHoveredDistrict((c) => (c === d.district ? null : c))}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="category-bar-head">
                    <div>
                      <strong style={{ fontSize: '0.92rem' }}>{d.district}</strong>
                      <span className="muted" style={{ fontSize: '0.78rem', marginLeft: 8 }}>
                        {d.count} athlete{d.count === 1 ? '' : 's'} &middot; Top Score {d.topIndex}
                      </span>
                    </div>
                    <span className="category-bar-score" style={{ color: 'var(--perf-green)' }}>
                      Avg <AnimatedCounter value={d.avgIndex} suffix="/100" />
                    </span>
                  </div>
                  <div className="category-bar-track" aria-hidden="true">
                    <motion.div
                      className="category-bar-fill"
                      style={{
                        backgroundColor: isSelected ? 'var(--action-coral)' : 'var(--perf-green)',
                      }}
                      initial={reduced ? { width: `${d.avgIndex}%` } : { width: '0%' }}
                      animate={{ width: `${Math.min(100, d.avgIndex)}%` }}
                      transition={{
                        duration: reduced ? 0 : 0.65,
                        delay: reduced ? 0 : i * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  </div>
                  {isHovered && (
                    <div className="category-bar-tooltip">
                      Click to {isSelected ? 'clear filter' : `filter rankings to ${d.district}`}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Full Filterable Rankings Table */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Rankings ({ageFilter})</h2>
          <span className="badge badge-neutral">
            Showing {rows.length} of {ageGroupRows.length} athletes
          </span>
        </div>

        <div className="form-grid" style={{ marginBottom: 16 }}>
          <div className="field">
            <label htmlFor="lb-age">Age Category</label>
            <select
              id="lb-age"
              className="select"
              value={ageFilter}
              onChange={(e) => setAgeFilter(e.target.value as AgeCategory)}
            >
              <option value="U14">U14</option>
              <option value="U16">U16</option>
              <option value="U19">U19</option>
              <option value="OPEN">OPEN</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="lb-district">District</label>
            <select
              id="lb-district"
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
            <label htmlFor="lb-school">School / College</label>
            <select
              id="lb-school"
              className="select"
              value={schoolFilter}
              onChange={(e) => setSchoolFilter(e.target.value)}
            >
              <option value="ALL">All Institutions</option>
              {schools.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Athlete</th>
                <th>Age</th>
                <th>District</th>
                <th>School / College</th>
                <th>Fitness Index</th>
                <th>Squat Improvement</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="muted">
                    No athletes match the selected filters.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <LeaderboardRow
                    key={`${row.athlete.id}-${ageFilter}-${districtFilter}-${schoolFilter}`}
                    rank={idx + 1}
                    athlete={row.athlete}
                    index={row.index}
                    squatDelta={row.squatDelta}
                    rowIndex={idx}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
