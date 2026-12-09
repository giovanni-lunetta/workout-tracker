import { useMemo, useState } from 'react';
import { Plus, Scale, Trash2, Trophy } from 'lucide-react';
import { LineChartSvg } from '../components/LineChartSvg';
import { MuscleHeatmapSvg } from '../components/MuscleHeatmapSvg';
import {
  computeMuscleWeeklyStats,
  getAllExercisePRs,
  getExerciseHistorySeries,
} from '../core/analytics';
import { MUSCLE_LABELS } from '../core/types';
import type { MuscleGroup } from '../core/types';
import { useStore } from '../store/useStore';

type ProgressView = 'muscles' | 'lifts' | 'prs' | 'body';

export function ProgressPage() {
  const workouts = useStore((s) => s.workouts);
  const bodyMetrics = useStore((s) => s.bodyMetrics);
  const settings = useStore((s) => s.settings);
  const getAllExercises = useStore((s) => s.getAllExercises);
  const addBodyMetric = useStore((s) => s.addBodyMetric);
  const deleteBodyMetric = useStore((s) => s.deleteBodyMetric);
  const loadSampleData = useStore((s) => s.loadSampleData);

  const [view, setView] = useState<ProgressView>('muscles');
  const [heatmapMode, setHeatmapMode] = useState<'volume' | 'recovery'>('volume');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | null>('chest');

  const allExercises = getAllExercises();
  const muscleStats = useMemo(
    () => computeMuscleWeeklyStats(workouts, allExercises),
    [workouts, allExercises]
  );

  const allPRs = useMemo(
    () => getAllExercisePRs(workouts, allExercises),
    [workouts, allExercises]
  );

  const loggedExerciseIds = useMemo(() => {
    const ids = new Set<string>();
    for (const w of workouts) {
      for (const ex of w.exercises) ids.add(ex.exerciseId);
    }
    return Array.from(ids);
  }, [workouts]);

  const [selectedExId, setSelectedExId] = useState<string>(() => loggedExerciseIds[0] ?? 'barbell_bench_press');
  const [liftMetric, setLiftMetric] = useState<'est1RM' | 'maxWeight' | 'totalVolume'>('est1RM');

  const effectiveExId = loggedExerciseIds.includes(selectedExId)
    ? selectedExId
    : loggedExerciseIds[0] ?? 'barbell_bench_press';

  const exerciseSeries = useMemo(
    () => getExerciseHistorySeries(effectiveExId, workouts),
    [effectiveExId, workouts]
  );

  const chartData = useMemo(
    () =>
      exerciseSeries.map((pt) => ({
        label: pt.label,
        value: pt[liftMetric],
      })),
    [exerciseSeries, liftMetric]
  );

  // Body metric form
  const [bmDate, setBmDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bmWeight, setBmWeight] = useState('');
  const [bmWaist, setBmWaist] = useState('');
  const [bmBf, setBmBf] = useState('');

  const weightChartData = useMemo(() => {
    return [...bodyMetrics]
      .filter((b) => b.bodyweight)
      .sort((a, b) => a.timestamp - b.timestamp)
      .map((b) => ({
        label: b.date.slice(5),
        value: b.bodyweight!,
      }));
  }, [bodyMetrics]);

  const handleSaveBodyMetric = () => {
    const w = bmWeight ? Number(bmWeight) : null;
    const waist = bmWaist ? Number(bmWaist) : null;
    const bf = bmBf ? Number(bmBf) : null;
    if (!w && !waist && !bf) return;
    addBodyMetric({
      date: bmDate,
      bodyweight: w,
      waistIn: waist,
      bodyFatPct: bf,
    });
    setBmWeight('');
    setBmWaist('');
    setBmBf('');
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Progress</h1>
          <p className="page-subtitle">All-time analytics & muscle balance</p>
        </div>
      </header>

      <div className="segmented" style={{ marginBottom: 16 }}>
        {(
          [
            ['muscles', 'Muscles'],
            ['lifts', 'Lifts'],
            ['prs', 'PRs'],
            ['body', 'Body'],
          ] as [ProgressView, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            id={`progress-tab-${id}`}
            type="button"
            className={`segmented-btn ${view === id ? 'active' : ''}`}
            onClick={() => setView(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* MUSCLES VIEW: Heatmap + Weekly Sets vs Target */}
      {view === 'muscles' && (
        <>
          <div className="card" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>Muscle Map</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className={`chip ${heatmapMode === 'volume' ? 'chip-cobalt' : ''}`}
                  onClick={() => setHeatmapMode('volume')}
                >
                  Weekly Volume
                </button>
                <button
                  type="button"
                  className={`chip ${heatmapMode === 'recovery' ? 'chip-emerald' : ''}`}
                  onClick={() => setHeatmapMode('recovery')}
                >
                  Recovery
                </button>
              </div>
            </div>

            <MuscleHeatmapSvg
              stats={muscleStats}
              mode={heatmapMode}
              selectedMuscle={selectedMuscle}
              onSelectMuscle={setSelectedMuscle}
            />
          </div>

          <div className="section-label">
            <span>Weekly Effective Sets (Last 7 Days)</span>
            <span>Primary 1.0 · Sec 0.5</span>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {[...muscleStats]
              .sort((a, b) => b.weeklySets - a.weeklySets)
              .map((m) => {
                const pct = Math.min(100, Math.round((m.weeklySets / m.targetMax) * 100));
                const inZone = m.weeklySets >= m.targetMin && m.weeklySets <= m.targetMax;
                const barColor =
                  m.weeklySets === 0
                    ? 'transparent'
                    : inZone
                      ? 'var(--emerald)'
                      : m.weeklySets > m.targetMax
                        ? 'var(--cyan)'
                        : 'var(--cobalt-bright)';
                return (
                  <button
                    key={m.muscle}
                    type="button"
                    style={{ textAlign: 'left', width: '100%' }}
                    onClick={() => setSelectedMuscle(m.muscle)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                      <span style={{ fontWeight: 700, color: selectedMuscle === m.muscle ? 'var(--cobalt-bright)' : 'var(--text-primary)' }}>
                        {MUSCLE_LABELS[m.muscle]}
                      </span>
                      <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>{m.weeklySets}</strong> / {m.targetMin}–{m.targetMax}
                      </span>
                    </div>
                    <div style={{ height: 6, borderRadius: 999, background: 'var(--bg-input)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: barColor, borderRadius: 999, transition: 'width 0.25s ease' }} />
                    </div>
                  </button>
                );
              })}
          </div>
        </>
      )}

      {/* LIFTS VIEW: All-Time 1RM / Weight / Volume Charts */}
      {view === 'lifts' && (
        <>
          {loggedExerciseIds.length === 0 ? (
            <div className="card empty-state">
              <p style={{ margin: '0 0 12px', fontSize: 13.5 }}>
                Complete workouts to unlock all-time Est. 1RM, max weight, and volume progression graphs.
              </p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadSampleData}>
                Load Sample Training Data
              </button>
            </div>
          ) : (
            <div className="card">
              <label className="field-label" htmlFor="chart-exercise-select">
                Select Exercise
              </label>
              <select
                id="chart-exercise-select"
                className="input"
                style={{ marginBottom: 12 }}
                value={effectiveExId}
                onChange={(e) => setSelectedExId(e.target.value)}
              >
                {loggedExerciseIds.map((id) => {
                  const ex = allExercises.find((e) => e.id === id);
                  return (
                    <option key={id} value={id}>
                      {ex?.name ?? id}
                    </option>
                  );
                })}
              </select>

              <div className="segmented" style={{ marginBottom: 14 }}>
                <button
                  type="button"
                  className={`segmented-btn ${liftMetric === 'est1RM' ? 'active' : ''}`}
                  onClick={() => setLiftMetric('est1RM')}
                >
                  Est. 1RM
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${liftMetric === 'maxWeight' ? 'active' : ''}`}
                  onClick={() => setLiftMetric('maxWeight')}
                >
                  Max Weight
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${liftMetric === 'totalVolume' ? 'active' : ''}`}
                  onClick={() => setLiftMetric('totalVolume')}
                >
                  Volume
                </button>
              </div>

              <LineChartSvg
                data={chartData}
                unit={settings.unit}
                accentColor={liftMetric === 'est1RM' ? '#3B82F6' : liftMetric === 'maxWeight' ? '#21C984' : '#19C3EB'}
              />
            </div>
          )}
        </>
      )}

      {/* PRs VIEW: Personal Record Cabinet */}
      {view === 'prs' && (
        <>
          {allPRs.length === 0 ? (
            <div className="card empty-state">
              <p style={{ margin: '0 0 12px', fontSize: 13.5 }}>
                Your heaviest sets and estimated 1RMs will automatically appear here.
              </p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadSampleData}>
                Load Sample Training Data
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {allPRs.map((pr) => (
                <div
                  key={pr.exerciseId}
                  className="card-compact"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Trophy size={14} color="var(--amber)" style={{ flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {pr.exerciseName}
                      </span>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                      Best: <span className="mono">{pr.maxWeight} {settings.unit} × {pr.maxWeightReps}</span> · {pr.totalSessions} sessions
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div className="mono" style={{ fontWeight: 700, fontSize: 16, color: 'var(--cobalt-bright)' }}>
                      {Math.round(pr.best1RM)} {settings.unit}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>EST 1RM</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* BODY VIEW: Bodyweight & Measurements */}
      {view === 'body' && (
        <>
          <div className="card" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Scale size={16} color="var(--cobalt-bright)" />
              <span style={{ fontWeight: 700, fontSize: 15 }}>Bodyweight Trend</span>
            </div>
            <LineChartSvg data={weightChartData} unit={settings.unit} accentColor="#3B82F6" height={150} />
          </div>

          <div className="card" style={{ marginBottom: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 12 }}>Log Weigh-In / Measurements</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
              <div>
                <label className="field-label">Date</label>
                <input type="date" className="input mono" value={bmDate} onChange={(e) => setBmDate(e.target.value)} />
              </div>
              <div>
                <label className="field-label">Bodyweight ({settings.unit})</label>
                <input
                  type="number"
                  step="0.1"
                  className="input mono"
                  placeholder="178.5"
                  value={bmWeight}
                  onChange={(e) => setBmWeight(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Waist (in)</label>
                <input
                  type="number"
                  step="0.1"
                  className="input mono"
                  placeholder="32.0"
                  value={bmWaist}
                  onChange={(e) => setBmWaist(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Body Fat (%)</label>
                <input
                  type="number"
                  step="0.1"
                  className="input mono"
                  placeholder="14.5"
                  value={bmBf}
                  onChange={(e) => setBmBf(e.target.value)}
                />
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-block" onClick={handleSaveBodyMetric}>
              <Plus size={16} /> Log Entry
            </button>
          </div>

          {bodyMetrics.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {bodyMetrics.map((b) => (
                <div
                  key={b.id}
                  className="card-compact"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <div>
                    <div className="mono" style={{ fontWeight: 700, fontSize: 13.5 }}>{b.date}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {b.bodyweight ? `${b.bodyweight} ${settings.unit}` : ''}
                      {b.waistIn ? ` · Waist ${b.waistIn}"` : ''}
                      {b.bodyFatPct ? ` · ${b.bodyFatPct}% BF` : ''}
                    </div>
                  </div>
                  <button type="button" className="btn-icon" onClick={() => deleteBodyMetric(b.id)} aria-label="Delete body entry">
                    <Trash2 size={14} color="var(--danger)" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
