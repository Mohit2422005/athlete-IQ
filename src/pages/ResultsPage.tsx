import { SportRecommendationCard } from '../components/cards/SportRecommendationCard';
import { StatusBadge } from '../components/cards/StatusBadge';
import { TalentScorecard } from '../components/cards/TalentScorecard';
import { StateBanner } from '../components/common/StateBanner';
import { computeCategoryScores, computeOverallFitnessIndex } from '../engine/scoring';
import { recommendSports } from '../engine/sportRecommender';
import { AssessmentRecord, AthleteProfile, RawAssessmentMetrics } from '../types/athlete';

interface ResultsPageProps {
  activeAthlete: AthleteProfile | null;
  assessments: AssessmentRecord[];
}

export function ResultsPage({ activeAthlete, assessments }: ResultsPageProps) {
  if (!activeAthlete) {
    return (
      <StateBanner
        variant="empty"
        title="No active athlete selected"
        message="Please register or select an active athlete to view results."
      />
    );
  }

  const athleteRecords = assessments.filter((a) => a.athleteId === activeAthlete.id);
  const categories = computeCategoryScores(activeAthlete.ageCategory, athleteRecords);
  const fitnessIndex = computeOverallFitnessIndex(categories);
  const recommendations = recommendSports(categories);

  const latestRaw: Partial<Record<'squat' | 'situp' | 'jump' | 'sprint', RawAssessmentMetrics>> = {};
  for (const type of ['squat', 'situp', 'jump', 'sprint'] as const) {
    const match = athleteRecords
      .filter((r) => r.testType === type)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];
    if (match) latestRaw[type] = match.rawMetrics;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 className="editorial-h1">Athlete Scorecard & Results</h1>
        <p className="editorial-subtitle">
          Provisional age-category scoring alongside raw biomechanical measurements.
        </p>
      </div>

      <TalentScorecard
        athlete={activeAthlete}
        categories={categories}
        overallFitnessIndex={fitnessIndex}
        latestRaw={latestRaw}
      />

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Explainable Sport Recommendations</h3>
          <span className="badge badge-neutral">Rule-Based Engine</span>
        </div>
        {recommendations.length === 0 ? (
          <StateBanner
            variant="empty"
            title="No sport recommendations yet"
            message="Complete at least one fitness assessment to generate sport suggestions."
          />
        ) : (
          <div className="grid-3">
            {recommendations.map((rec) => (
              <SportRecommendationCard key={rec.sport} recommendation={rec} />
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Assessment Reliability & Session History</h3>
          <span className="badge badge-amber">Separate from Performance</span>
        </div>
        {athleteRecords.length === 0 ? (
          <StateBanner
            variant="empty"
            title="No assessments recorded yet"
            message="Completed tests will appear here with their heuristic reliability index."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Test</th>
                  <th>Raw Result</th>
                  <th>Reliability Index</th>
                  <th>Session Integrity</th>
                </tr>
              </thead>
              <tbody>
                {athleteRecords.map((r) => (
                  <tr key={r.id}>
                    <td>{new Date(r.timestamp).toLocaleDateString()}</td>
                    <td style={{ textTransform: 'uppercase', fontWeight: 700 }}>{r.testType}</td>
                    <td>
                      {r.testType === 'squat' && `${r.rawMetrics.validReps} valid / ${r.rawMetrics.invalidReps ?? 0} invalid`}
                      {r.testType === 'situp' && `${r.rawMetrics.validReps} valid / ${r.rawMetrics.invalidReps ?? 0} invalid`}
                      {r.testType === 'jump' && `${r.rawMetrics.jumpHeightCm ?? '—'} cm`}
                      {r.testType === 'sprint' && `${r.rawMetrics.avgSpeedMps ?? '—'} m/s`}
                    </td>
                    <td>
                      <StatusBadge
                        status={r.reliability.tier}
                        label={`${r.reliability.index}/100 (${r.reliability.tier})`}
                      />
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
    </div>
  );
}
