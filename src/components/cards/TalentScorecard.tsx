import { BENCHMARK_DISCLAIMER } from '../../config/benchmarks';
import { AthleteProfile, CategoryScores, RawAssessmentMetrics } from '../../types/athlete';
import { AnimatedCounter, AnimatedProgressRing } from '../charts/AnimatedMetrics';

interface TalentScorecardProps {
  athlete: AthleteProfile;
  categories: CategoryScores;
  overallFitnessIndex: number | null;
  latestRaw: Partial<Record<'squat' | 'situp' | 'jump' | 'sprint', RawAssessmentMetrics>>;
}

export function TalentScorecard({
  athlete,
  categories,
  overallFitnessIndex,
  latestRaw,
}: TalentScorecardProps) {
  const renderScore = (val: number | null) =>
    val === null ? (
      <span className="muted" style={{ fontSize: '0.82rem' }}>
        INSUFFICIENT DATA
      </span>
    ) : (
      <AnimatedCounter value={val} suffix="/100" />
    );

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h3 className="card-title" style={{ fontSize: '1.3rem' }}>
              {athlete.displayName}
            </h3>
            <span className="badge badge-coral">{athlete.ageCategory}</span>
            {athlete.isDemo && <span className="badge badge-demo">DEMO DATA</span>}
          </div>
          <div className="muted" style={{ marginTop: 4 }}>
            {athlete.id} · {athlete.district} · {athlete.schoolOrCollege}
          </div>
        </div>
        <AnimatedProgressRing
          value={overallFitnessIndex}
          size={92}
          strokeWidth={8}
          tone="green"
          sublabel="INDEX"
        />
      </div>

      <div className="grid-4" style={{ marginBottom: 14 }}>
        <div className="metric-tile">
          <span className="metric-label">Speed (Normalised)</span>
          <span className="metric-value coral" style={{ fontSize: '1.4rem' }}>
            {renderScore(categories.speed)}
          </span>
          <span className="muted">
            Raw:{' '}
            {latestRaw.sprint?.avgSpeedMps !== undefined
              ? `${latestRaw.sprint.avgSpeedMps} m/s (${latestRaw.sprint.sprintDistanceM}m)`
              : 'Not tested'}
          </span>
        </div>

        <div className="metric-tile">
          <span className="metric-label">Lower-Body Power</span>
          <span className="metric-value green" style={{ fontSize: '1.4rem' }}>
            {renderScore(categories.lowerBodyPower)}
          </span>
          <span className="muted">
            Raw:{' '}
            {latestRaw.jump?.jumpHeightCm !== undefined
              ? `${latestRaw.jump.jumpHeightCm} cm (${latestRaw.jump.flightTimeMs} ms)`
              : 'Not tested'}
          </span>
        </div>

        <div className="metric-tile">
          <span className="metric-label">Core Endurance</span>
          <span className="metric-value amber" style={{ fontSize: '1.4rem' }}>
            {renderScore(categories.coreEndurance)}
          </span>
          <span className="muted">
            Raw:{' '}
            {latestRaw.situp?.validReps !== undefined
              ? `${latestRaw.situp.validReps} valid / ${latestRaw.situp.invalidReps ?? 0} invalid`
              : 'Not tested'}
          </span>
        </div>

        <div className="metric-tile">
          <span className="metric-label">Movement Control</span>
          <span className="metric-value green" style={{ fontSize: '1.4rem' }}>
            {renderScore(categories.movementControl)}
          </span>
          <span className="muted">
            Raw:{' '}
            {latestRaw.squat?.validReps !== undefined
              ? `${latestRaw.squat.validReps} valid / ${latestRaw.squat.invalidReps ?? 0} invalid`
              : 'Not tested'}
          </span>
        </div>
      </div>

      <div className="alert alert-info" style={{ fontSize: '0.82rem' }}>
        <span>{BENCHMARK_DISCLAIMER} Raw measurements are kept separate from normalised scores.</span>
      </div>
    </div>
  );
}
