import { useMemo, useState } from 'react';
import { LeaderboardRow } from '../components/cards/LeaderboardRow';
import { computeCategoryScores, computeOverallFitnessIndex } from '../engine/scoring';
import { AgeCategory, AssessmentRecord, AthleteProfile } from '../types/athlete';

interface LeaderboardPageProps {
  athletes: AthleteProfile[];
  assessments: AssessmentRecord[];
}

export function LeaderboardPage({ athletes, assessments }: LeaderboardPageProps) {
  const [ageFilter, setAgeFilter] = useState<AgeCategory>('U16');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [schoolFilter, setSchoolFilter] = useState('ALL');

  const districts = useMemo(
    () => Array.from(new Set(athletes.map((a) => a.district))).sort(),
    [athletes]
  );
  const schools = useMemo(
    () => Array.from(new Set(athletes.map((a) => a.schoolOrCollege))).sort(),
    [athletes]
  );

  const rows = useMemo(() => {
    return athletes
      .filter((a) => a.ageCategory === ageFilter)
      .filter((a) => districtFilter === 'ALL' || a.district === districtFilter)
      .filter((a) => schoolFilter === 'ALL' || a.schoolOrCollege === schoolFilter)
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
      .sort((a, b) => b.index - a.index);
  }, [athletes, assessments, ageFilter, districtFilter, schoolFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 className="editorial-h1">District & College Leaderboard</h1>
        <p className="editorial-subtitle">
          Fair, age-category-isolated rankings across performance and personal improvement.
        </p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Rankings ({ageFilter})</h2>
          <span className="badge badge-demo">Sample profiles marked DEMO DATA</span>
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
                    key={row.athlete.id}
                    rank={idx + 1}
                    athlete={row.athlete}
                    index={row.index}
                    squatDelta={row.squatDelta}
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
