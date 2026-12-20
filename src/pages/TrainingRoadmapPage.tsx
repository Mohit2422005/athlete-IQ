import { Award, Flame } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { TrainingRoadmapCard } from '../components/cards/TrainingRoadmapCard';
import { AnimatedCounter, AnimatedProgressRing } from '../components/charts/AnimatedMetrics';
import { StateBanner } from '../components/common/StateBanner';
import { computeCategoryScores } from '../engine/scoring';
import { generateTrainingPlan } from '../engine/trainingPlanner';
import { AssessmentRecord, AthleteProfile } from '../types/athlete';

interface TrainingRoadmapPageProps {
  activeAthlete: AthleteProfile | null;
  assessments: AssessmentRecord[];
}

const WEEKLY_STORAGE_PREFIX = 'athlete_iq_weekly_days_v1_';

function loadCompletedDays(athleteId: string | null): number[] {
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

function computeStreak(days: number[]): number {
  const set = new Set(days);
  let streak = 0;
  for (let d = 1; d <= 7; d++) {
    if (set.has(d)) streak += 1;
    else break;
  }
  return streak;
}

export function TrainingRoadmapPage({ activeAthlete, assessments }: TrainingRoadmapPageProps) {
  const reduced = useReducedMotion();
  const [completedDays, setCompletedDays] = useState<number[]>(() =>
    loadCompletedDays(activeAthlete?.id ?? null)
  );

  useEffect(() => {
    setCompletedDays(loadCompletedDays(activeAthlete?.id ?? null));
  }, [activeAthlete?.id]);

  if (!activeAthlete) {
    return (
      <StateBanner
        variant="empty"
        title="No active athlete selected"
        message="Select or register an athlete to view their 7-day training plan."
      />
    );
  }

  const toggleDay = (day: number) => {
    setCompletedDays((prev) => {
      const next = prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day].sort((a, b) => a - b);
      try {
        localStorage.setItem(`${WEEKLY_STORAGE_PREFIX}${activeAthlete.id}`, JSON.stringify(next));
      } catch {
        // Ignore storage error on prototype helper state
      }
      return next;
    });
  };

  const athleteRecords = assessments.filter((a) => a.athleteId === activeAthlete.id);
  const scores = computeCategoryScores(activeAthlete.ageCategory, athleteRecords);
  const plan = generateTrainingPlan(scores);
  const pct = Math.round((completedDays.length / 7) * 100);
  const streak = computeStreak(completedDays);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 className="editorial-h1">7-Day Personal Training Roadmap</h1>
        <p className="editorial-subtitle">
          Rule-based beginner schedule for {activeAthlete.displayName}, prioritizing weaker fitness categories.
        </p>
      </div>

      {/* Animated Weekly Progress & Streak Overview */}
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
            <AnimatedProgressRing
              value={pct}
              size={98}
              strokeWidth={8}
              tone="green"
              sublabel="WEEKLY"
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <h2 className="card-title">
                <AnimatedCounter value={completedDays.length} suffix=" of 7 Days Completed" />
              </h2>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="badge badge-coral">
                  <Flame size={12} /> Day 1+ Streak: {streak} day{streak === 1 ? '' : 's'}
                </span>
                {completedDays.length === 7 && (
                  <span className="badge badge-green">
                    <Award size={12} /> Full Week Complete
                  </span>
                )}
              </div>
              <span className="muted" style={{ fontSize: '0.84rem' }}>
                Mark days below as you complete them; progress stays synced with your Athlete Dashboard.
              </span>
            </div>
          </div>
          <span className="badge badge-green">Transparent Rule Engine</span>
        </div>

        <div className="progress-bar-track" style={{ marginTop: 14 }} aria-hidden="true">
          <motion.div
            className="progress-bar-fill"
            initial={reduced ? { width: `${pct}%` } : { width: '0%' }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: reduced ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </section>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">7-Day Timeline</h2>
          <span className="badge badge-neutral">Click Details to expand drills &amp; rest times</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {plan.map((day) => (
            <TrainingRoadmapCard
              key={day.day}
              dayPlan={day}
              completed={completedDays.includes(day.day)}
              onToggleComplete={toggleDay}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
