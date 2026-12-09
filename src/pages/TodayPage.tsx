import { useMemo, useState } from 'react';
import {
  Calculator,
  ChevronRight,
  Flame,
  Play,
  Plus,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { PlateCalculatorModal } from '../components/PlateCalculatorModal';
import { RoutinePreviewModal } from '../components/RoutinePreviewModal';
import {
  computeMuscleWeeklyStats,
  getAllExercisePRs,
  getWeeklyStreak,
  getWeeklyWorkoutCount,
} from '../core/analytics';
import { MUSCLE_LABELS } from '../core/types';
import type { RoutineTemplate, WorkoutSplit } from '../core/types';
import { useStore } from '../store/useStore';

export function TodayPage() {
  const splits = useStore((s) => s.splits);
  const workouts = useStore((s) => s.workouts);
  const settings = useStore((s) => s.settings);
  const activeWorkout = useStore((s) => s.activeWorkout);
  const getAllExercises = useStore((s) => s.getAllExercises);
  const startRoutineWorkout = useStore((s) => s.startRoutineWorkout);
  const startEmptyWorkout = useStore((s) => s.startEmptyWorkout);
  const setShowActiveWorkoutScreen = useStore((s) => s.setShowActiveWorkoutScreen);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const loadSampleData = useStore((s) => s.loadSampleData);

  const [showPlateCalc, setShowPlateCalc] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<{ split: WorkoutSplit; routine: RoutineTemplate } | null>(null);

  const allExercises = getAllExercises();
  const exMap = useMemo(() => new Map(allExercises.map((e) => [e.id, e])), [allExercises]);

  const activeSplit = splits.find((s) => s.isActive) ?? splits[0];
  const nextRoutine =
    activeSplit && activeSplit.routines.length > 0
      ? activeSplit.routines[activeSplit.nextRoutineIndex % activeSplit.routines.length]
      : null;

  const weeklyWorkouts = useMemo(() => getWeeklyWorkoutCount(workouts), [workouts]);
  const weeklyStreak = useMemo(
    () => getWeeklyStreak(workouts, settings.weeklyGoalWorkouts),
    [workouts, settings.weeklyGoalWorkouts]
  );

  const weeklyVolume = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return workouts
      .filter((w) => (w.finishedAt ?? 0) >= sevenDaysAgo)
      .reduce((sum, w) => sum + w.totalVolume, 0);
  }, [workouts]);

  const topPRs = useMemo(() => getAllExercisePRs(workouts, allExercises).slice(0, 3), [workouts, allExercises]);

  const freshMuscles = useMemo(() => {
    const stats = computeMuscleWeeklyStats(workouts, allExercises);
    return stats
      .filter((m) => m.recoveryPct >= 95 && m.weeklySets < m.targetMin)
      .slice(0, 4);
  }, [workouts, allExercises]);

  const handleSelectRoutine = (split: WorkoutSplit, routine: RoutineTemplate) => {
    setPreviewTarget({ split, routine });
  };

  const handleLaunchEmpty = () => {
    if (activeWorkout) {
      setShowActiveWorkoutScreen(true);
      return;
    }
    startEmptyWorkout();
  };

  const weeklyPct = Math.min(100, Math.round((weeklyWorkouts / Math.max(1, settings.weeklyGoalWorkouts)) * 100));

  return (
    <div>
      {/* Header */}
      <header className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <img
            src="./icon-192.png"
            alt="Tempo"
            style={{ width: 38, height: 38, borderRadius: 11, border: '1px solid var(--border-medium)' }}
          />
          <div>
            <h1 className="page-title" style={{ fontSize: 21, lineHeight: 1.15 }}>
              Tempo
            </h1>
            <p className="page-subtitle" style={{ fontSize: 12 }}>
              {activeSplit ? `${activeSplit.name} · ${activeSplit.daysPerWeek}d/wk` : 'Strength & Split Tracker'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {weeklyStreak > 0 && (
            <span className="chip chip-amber mono" style={{ padding: '5px 10px' }}>
              <Flame size={13} />
              {weeklyStreak}w
            </span>
          )}
          <button
            id="today-plate-calc-btn"
            type="button"
            className="btn-icon"
            onClick={() => setShowPlateCalc(true)}
            aria-label="Open plate calculator"
            title="Plate Calculator"
          >
            <Calculator size={18} />
          </button>
        </div>
      </header>

      {/* Active Session Resume Hero OR Next Up Split Hero */}
      {activeWorkout ? (
        <div className="hero-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="chip chip-emerald">Session In Progress</span>
            <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {activeWorkout.completedSets} sets done
            </span>
          </div>
          <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>
            {activeWorkout.name}
          </h2>
          <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-secondary)' }}>
            {activeWorkout.exercises.length} exercises queued · {activeWorkout.totalVolume.toLocaleString()} {activeWorkout.unit} lifted
          </p>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => setShowActiveWorkoutScreen(true)}
          >
            <Play size={17} fill="currentColor" />
            Resume Active Workout
          </button>
        </div>
      ) : nextRoutine && activeSplit ? (
        <div className="hero-card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="chip chip-cobalt">Up Next in Split</span>
            <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {nextRoutine.exercises.length} exercises
            </span>
          </div>

          <h2 style={{ margin: '0 0 4px', fontSize: 23, fontWeight: 800, letterSpacing: '-0.025em' }}>
            {nextRoutine.name}
          </h2>
          {nextRoutine.subtitle && (
            <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)' }}>
              {nextRoutine.subtitle}
            </p>
          )}

          {/* Exercise preview chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 18 }}>
            {nextRoutine.exercises.slice(0, 4).map((e) => (
              <span key={e.id} className="chip" style={{ fontSize: 11 }}>
                {exMap.get(e.exerciseId)?.name ?? e.exerciseId}
              </span>
            ))}
            {nextRoutine.exercises.length > 4 && (
              <span className="chip" style={{ fontSize: 11 }}>
                +{nextRoutine.exercises.length - 4} more
              </span>
            )}
          </div>

          <button
            id="start-next-workout-btn"
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => handleSelectRoutine(activeSplit, nextRoutine)}
          >
            <Play size={17} fill="currentColor" />
            Preview & Start {nextRoutine.name}
          </button>
        </div>
      ) : null}

      {/* Split Day Switcher + Empty Workout */}
      {activeSplit && activeSplit.routines.length > 0 && (
        <>
          <div className="section-label">
            <span>{activeSplit.name} Days</span>
            <button
              type="button"
              style={{ color: 'var(--cobalt-bright)', fontSize: 11.5, fontWeight: 700 }}
              onClick={() => setActiveTab('splits')}
            >
              Manage Splits
            </button>
          </div>
          <div className="h-scroll" style={{ marginBottom: 12 }}>
            {activeSplit.routines.map((rt, idx) => {
              const isNext = idx === activeSplit.nextRoutineIndex % activeSplit.routines.length;
              return (
                <button
                  key={rt.id}
                  type="button"
                  className="card-compact"
                  style={{
                    minWidth: 162,
                    textAlign: 'left',
                    borderColor: isNext ? 'hsla(221, 92%, 62%, 0.45)' : 'var(--border-subtle)',
                    flexShrink: 0,
                  }}
                  onClick={() => handleSelectRoutine(activeSplit, rt)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span className="mono" style={{ fontSize: 10.5, color: isNext ? 'var(--cobalt-bright)' : 'var(--text-muted)', fontWeight: 700 }}>
                      DAY {idx + 1}
                    </span>
                    <Play size={13} color="var(--cobalt-bright)" />
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>{rt.name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {rt.exercises.length} lifts · {rt.exercises.reduce((s, e) => s + e.defaultSets, 0)} sets
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      <button
        id="start-empty-workout-btn"
        type="button"
        className="btn btn-secondary btn-block"
        onClick={handleLaunchEmpty}
        style={{ marginBottom: 18 }}
      >
        <Plus size={17} />
        Start Empty Workout
      </button>

      {/* Weekly Pulse Stats */}
      <div className="section-label">
        <span>Weekly Pulse</span>
        <span className="mono" style={{ color: 'var(--text-secondary)' }}>
          Goal: {weeklyWorkouts}/{settings.weeklyGoalWorkouts}
        </span>
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 13.5, fontWeight: 700 }}>Weekly Consistency</span>
          <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--cobalt-bright)' }}>
            {weeklyPct}%
          </span>
        </div>
        <div style={{ height: 8, borderRadius: 999, background: 'var(--bg-input)', overflow: 'hidden', marginBottom: 14 }}>
          <div
            style={{
              width: `${weeklyPct}%`,
              height: '100%',
              borderRadius: 999,
              background: weeklyPct >= 100 ? 'var(--emerald)' : 'linear-gradient(90deg, var(--cobalt) 0%, var(--cyan) 100%)',
              transition: 'width 0.3s ease',
            }}
          />
        </div>

        <div className="stat-grid">
          <div style={{ textAlign: 'center' }}>
            <div className="stat-value">{weeklyWorkouts}</div>
            <div className="stat-label">This Week</div>
          </div>
          <div style={{ textAlign: 'center', borderLeft: '1px solid var(--border-subtle)', borderRight: '1px solid var(--border-subtle)' }}>
            <div className="stat-value">
              {weeklyVolume >= 1000 ? `${(weeklyVolume / 1000).toFixed(1)}k` : weeklyVolume}
            </div>
            <div className="stat-label">7d Vol ({settings.unit})</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div className="stat-value">{workouts.length}</div>
            <div className="stat-label">All Sessions</div>
          </div>
        </div>
      </div>

      {/* First-run sample data helper */}
      {workouts.length === 0 ? (
        <div className="card" style={{ borderColor: 'hsla(221, 92%, 62%, 0.25)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 11,
                background: 'var(--cobalt-dim)',
                color: 'var(--cobalt-bright)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Sparkles size={19} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 14.5 }}>Want to preview charts & overload nudges?</div>
              <p style={{ margin: '4px 0 12px', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Load 3 weeks of realistic sample workouts to test 1RM graphs, PR badges, and the muscle heatmap. You can wipe it in one tap anytime in Library & Settings.
              </p>
              <button
                id="load-sample-data-btn"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={loadSampleData}
              >
                Load Sample Training History
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Top Strength Records */}
          {topPRs.length > 0 && (
            <>
              <div className="section-label">
                <span>Top Estimated 1RMs</span>
                <button
                  type="button"
                  style={{ color: 'var(--cobalt-bright)', fontSize: 11.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 2 }}
                  onClick={() => setActiveTab('progress')}
                >
                  All Analytics <ChevronRight size={13} />
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {topPRs.map((pr) => (
                  <button
                    key={pr.exerciseId}
                    type="button"
                    className="card-compact"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', textAlign: 'left' }}
                    onClick={() => setActiveTab('progress')}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <Trophy size={16} color="var(--amber)" style={{ flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {pr.exerciseName}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          Best set: {pr.best1RMWeight} {settings.unit} × {pr.best1RMReps}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div className="mono" style={{ fontWeight: 700, fontSize: 15, color: 'var(--cobalt-bright)' }}>
                        {Math.round(pr.best1RM)} {settings.unit}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>EST 1RM</div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Fresh muscles ready to train */}
          {freshMuscles.length > 0 && (
            <>
              <div className="section-label">
                <span>Fresh & Ready for Volume</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {freshMuscles.map((m) => (
                  <span key={m.muscle} className="chip chip-emerald">
                    <Zap size={11} />
                    {MUSCLE_LABELS[m.muscle]} ({m.weeklySets}/{m.targetMin} sets)
                  </span>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {showPlateCalc && (
        <PlateCalculatorModal
          initialWeight={settings.unit === 'lbs' ? 135 : 60}
          unit={settings.unit}
          defaultBarWeight={settings.unit === 'lbs' ? settings.barbellWeightLbs : settings.barbellWeightKg}
          onClose={() => setShowPlateCalc(false)}
        />
      )}

      {previewTarget && (
        <RoutinePreviewModal
          split={previewTarget.split}
          routine={previewTarget.routine}
          onConfirmStart={() => startRoutineWorkout(previewTarget.split.id, previewTarget.routine.id)}
          onResumeActive={() => setShowActiveWorkoutScreen(true)}
          onClose={() => setPreviewTarget(null)}
        />
      )}
    </div>
  );
}
