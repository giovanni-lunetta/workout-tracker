import { useMemo, useState } from 'react';
import { Plus, Scale, Trash2, Trophy } from 'lucide-react';
import { LineChartSvg } from '../components/LineChartSvg';
import { MuscleHeatmapSvg } from '../components/MuscleHeatmapSvg';
import {
  computeMuscleWeeklyStats,
  formatDateKey,
  getAllExercisePRs,
  getExerciseHistorySeries,
} from '../core/analytics';
import { convertWeightPrecise } from '../core/calculators';
import { MUSCLE_LABELS } from '../core/types';
import type { BodyMetricEntry, MuscleGroup, WeightUnit } from '../core/types';
import { useStore } from '../store/useStore';

type ProgressView = 'muscles' | 'lifts' | 'prs' | 'body';

/** Bodyweight in the unit currently selected, whatever unit it was logged in. */
function bodyweightIn(entry: BodyMetricEntry, unit: WeightUnit): number | null {
  if (entry.bodyweight === null || entry.bodyweight === undefined) return null;
  return convertWeightPrecise(entry.bodyweight, entry.unit ?? unit, unit);
}

function formatBodyDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatChartDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate.slice(5);
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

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
    () => getAllExercisePRs(workouts, allExercises, settings.unit),
    [workouts, allExercises, settings.unit]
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
    () => getExerciseHistorySeries(effectiveExId, workouts, settings.unit),
    [effectiveExId, workouts, settings.unit]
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
  // Local calendar date (toISOString would give tomorrow's date in the evening in US time zones)
  const [bmDate, setBmDate] = useState(() => formatDateKey(Date.now()));
  const [bmWeight, setBmWeight] = useState('');
  const [bmWaist, setBmWaist] = useState('');
  const [bmBf, setBmBf] = useState('');

  const weightChartData = useMemo(() => {
    return [...bodyMetrics]
      .filter((b) => b.bodyweight)
      .sort((a, b) => a.timestamp - b.timestamp)
      .map((b) => ({
        label: formatChartDate(b.date),
        value: bodyweightIn(b, settings.unit) ?? 0,
      }));
  }, [bodyMetrics, settings.unit]);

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
            <span>Weekly Effective Sets</span>
            <span className="mono" style={{ textTransform: 'none', letterSpacing: 0, color: 'var(--text-secondary)' }}>
              7d · 1.0× / 0.5×
            </span>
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
            <div className="ios-group">
              {allPRs.map((pr) => (
                <div key={pr.exerciseId} className="ios-row">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14.5, display: 'flex', alignItems: 'flex-start', gap: 7 }}>
                      <Trophy size={14} color="var(--amber)" style={{ flexShrink: 0, marginTop: 3 }} />
                      <span className="clamp-2" style={{ lineHeight: 1.3 }}>
                        {pr.exerciseName}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                      Best: <span className="mono">{pr.maxWeight} {settings.unit} × {pr.maxWeightReps}</span> ·{' '}
                      {pr.totalSessions} {pr.totalSessions === 1 ? 'session' : 'sessions'}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div className="mono" style={{ fontWeight: 700, fontSize: 16, color: 'var(--cobalt-bright)' }}>
                      {Math.round(pr.best1RM)} {settings.unit}
                    </div>
                    <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
                      EST 1RM
                    </div>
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
            <LineChartSvg
              data={weightChartData}
              unit={settings.unit}
              accentColor="#3B82F6"
              height={150}
              deltaTone="neutral"
            />
          </div>

          <div className="card" style={{ marginBottom: 14 }}>
            <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 12 }}>Log Weigh-In / Measurements</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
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
            <div className="ios-group">
              {bodyMetrics.map((b) => (
                <div key={b.id} className="ios-row">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>
                      {formatBodyDate(b.date)}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 5 }}>
                      {b.bodyweight !== null && b.bodyweight !== undefined && (
                        <span className="chip chip-cobalt mono" style={{ padding: '2px 8px', fontSize: 11.5 }}>
                          {bodyweightIn(b, settings.unit)} {settings.unit}
                        </span>
                      )}
                      {b.waistIn !== null && b.waistIn !== undefined && (
                        <span className="chip mono" style={{ padding: '2px 8px', fontSize: 11.5 }}>
                          Waist {b.waistIn}&quot;
                        </span>
                      )}
                      {b.bodyFatPct !== null && b.bodyFatPct !== undefined && (
                        <span className="chip mono" style={{ padding: '2px 8px', fontSize: 11.5 }}>
                          {b.bodyFatPct}% BF
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-icon"
                    style={{ width: 32, height: 32, minHeight: 32, flexShrink: 0 }}
                    onClick={() => deleteBodyMetric(b.id)}
                    aria-label="Delete body entry"
                  >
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
