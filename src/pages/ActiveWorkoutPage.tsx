import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calculator,
  Check,
  ChevronDown,
  Flame,
  Link2,
  MoreHorizontal,
  PlayCircle,
  Plus,
  RefreshCw,
  StickyNote,
  Timer,
  Trash2,
  TrendingUp,
  Video,
  X,
} from 'lucide-react';
import { setScreenWakeLock } from '../adapters/wakeLock';
import { ExercisePickerModal } from '../components/ExercisePickerModal';
import { PlateCalculatorModal } from '../components/PlateCalculatorModal';
import { RestTimerDock } from '../components/RestTimerDock';
import { WarmupGeneratorModal } from '../components/WarmupGeneratorModal';
import {
  computeOverloadRecommendation,
  getPreviousGhostsForExercise,
} from '../core/progression';
import { EQUIPMENT_LABELS, MUSCLE_LABELS, SET_TYPE_META } from '../core/types';
import type { SetType, WorkoutExercise } from '../core/types';
import { useStore } from '../store/useStore';

function formatElapsed(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${mins}:${String(s).padStart(2, '0')}`;
}

export function ActiveWorkoutPage() {
  const activeWorkout = useStore((s) => s.activeWorkout);
  const workouts = useStore((s) => s.workouts);
  const settings = useStore((s) => s.settings);
  const restTimer = useStore((s) => s.restTimer);
  const customExercises = useStore((s) => s.customExercises);
  const exerciseVideoUrls = useStore((s) => s.exerciseVideoUrls);
  const getAllExercises = useStore((s) => s.getAllExercises);

  const setShowActiveWorkoutScreen = useStore((s) => s.setShowActiveWorkoutScreen);
  const updateActiveWorkoutName = useStore((s) => s.updateActiveWorkoutName);
  const addExerciseToActive = useStore((s) => s.addExerciseToActive);
  const swapExerciseInActive = useStore((s) => s.swapExerciseInActive);
  const removeExerciseFromActive = useStore((s) => s.removeExerciseFromActive);
  const moveExerciseInActive = useStore((s) => s.moveExerciseInActive);
  const toggleSupersetWithNext = useStore((s) => s.toggleSupersetWithNext);
  const updateExerciseRestSeconds = useStore((s) => s.updateExerciseRestSeconds);
  const updateExerciseNote = useStore((s) => s.updateExerciseNote);
  const setExerciseVideoUrl = useStore((s) => s.setExerciseVideoUrl);
  const addSetToExercise = useStore((s) => s.addSetToExercise);
  const insertWarmupSets = useStore((s) => s.insertWarmupSets);
  const updateSet = useStore((s) => s.updateSet);
  const toggleSetComplete = useStore((s) => s.toggleSetComplete);
  const deleteSet = useStore((s) => s.deleteSet);
  const startRestTimer = useStore((s) => s.startRestTimer);
  const finishActiveWorkout = useStore((s) => s.finishActiveWorkout);
  const discardActiveWorkout = useStore((s) => s.discardActiveWorkout);

  const [now, setNow] = useState(() => Date.now());
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [swapTarget, setSwapTarget] = useState<WorkoutExercise | null>(null);
  const [plateCalcTarget, setPlateCalcTarget] = useState<{ weight: number; wexId?: string } | null>(null);
  const [warmupTarget, setWarmupTarget] = useState<{ wexId: string; name: string; weight: number } | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [openNoteIds, setOpenNoteIds] = useState<Record<string, boolean>>({});
  const [setTypePicker, setSetTypePicker] = useState<{ wexId: string; setId: string } | null>(null);
  const [showFinishSheet, setShowFinishSheet] = useState(false);
  const [finishNotes, setFinishNotes] = useState('');
  const [updateTemplate, setUpdateTemplate] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const exMap = useMemo(
    () => new Map(getAllExercises().map((e) => [e.id, e])),
    [getAllExercises, customExercises, exerciseVideoUrls]
  );

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (settings.keepScreenAwake) {
      setScreenWakeLock(true);
    }
    return () => {
      setScreenWakeLock(false);
    };
  }, [settings.keepScreenAwake]);

  if (!activeWorkout) return null;

  const elapsedSec = Math.max(0, Math.floor((now - activeWorkout.startedAt) / 1000));
  const showIntensity = settings.intensityMetric !== 'off';
  const barWeight = settings.unit === 'lbs' ? settings.barbellWeightLbs : settings.barbellWeightKg;

  const handleApplySuggestion = (wex: WorkoutExercise, weight: number | null, reps: number | null) => {
    wex.sets.forEach((s) => {
      if (!s.completed && s.type !== 'warmup') {
        updateSet(wex.id, s.id, {
          weight: weight !== null ? weight : s.weight,
          reps: reps !== null ? reps : s.reps,
        });
      }
    });
  };

  return (
    <div className="workout-screen">
      {/* Top Bar */}
      <div className="workout-topbar">
        <button
          id="minimize-workout-btn"
          type="button"
          className="btn-icon"
          onClick={() => setShowActiveWorkoutScreen(false)}
          aria-label="Minimize workout"
          title="Minimize (keeps session running)"
        >
          <ChevronDown size={20} />
        </button>

        <div style={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
          <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: 'var(--cobalt-bright)' }}>
            {formatElapsed(elapsedSec)}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
            {activeWorkout.completedSets} sets · {activeWorkout.totalVolume.toLocaleString()} {activeWorkout.unit}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="btn-icon"
            onClick={() => startRestTimer(settings.defaultRestSeconds, 'Manual Rest')}
            aria-label="Start rest timer"
            title="Start Rest Timer"
          >
            <Timer size={17} color={restTimer.active ? 'var(--cobalt-bright)' : undefined} />
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={() => setPlateCalcTarget({ weight: settings.unit === 'lbs' ? 135 : 60 })}
            aria-label="Open plate calculator"
            title="Plate Calculator"
          >
            <Calculator size={17} />
          </button>
          <button
            id="finish-workout-btn"
            type="button"
            className="btn btn-emerald btn-sm"
            style={{ padding: '0 14px', minHeight: 38 }}
            onClick={() => setShowFinishSheet(true)}
          >
            Finish
          </button>
        </div>
      </div>

      {/* Scrollable Exercise Cards */}
      <div className="workout-body">
        <input
          className="input"
          value={activeWorkout.name}
          onChange={(e) => updateActiveWorkoutName(e.target.value)}
          style={{
            background: 'transparent',
            border: 'none',
            padding: '0 2px',
            fontSize: 21,
            fontWeight: 800,
            letterSpacing: '-0.025em',
            marginBottom: 14,
            minHeight: 34,
          }}
          aria-label="Workout Name"
        />

        {activeWorkout.exercises.length === 0 ? (
          <div className="card empty-state" style={{ marginBottom: 16 }}>
            <p style={{ margin: '0 0 14px', fontSize: 14 }}>
              No exercises in this session yet. Add your first lift to start logging sets.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowAddPicker(true)}
            >
              <Plus size={17} /> Add First Exercise
            </button>
          </div>
        ) : (
          activeWorkout.exercises.map((wex, exIndex) => {
            const ex = exMap.get(wex.exerciseId);
            const ghosts = getPreviousGhostsForExercise(wex.exerciseId, workouts);
            const overload = computeOverloadRecommendation(
              ex,
              workouts,
              activeWorkout.unit,
              wex.targetRepMin ?? 8,
              wex.targetRepMax ?? 12,
              wex.targetRir ?? 2
            );
            const prevEx = activeWorkout.exercises[exIndex - 1];
            const nextEx = activeWorkout.exercises[exIndex + 1];
            const isLinkedNext = !!wex.supersetGroupId && nextEx?.supersetGroupId === wex.supersetGroupId;
            const isInSuperset = !!wex.supersetGroupId && (isLinkedNext || prevEx?.supersetGroupId === wex.supersetGroupId);
            const noteVisible = openNoteIds[wex.id] || Boolean(wex.notes);

            let workingNum = 0;

            return (
              <div
                key={wex.id}
                className={`card exercise-card ${isInSuperset ? 'in-superset' : ''}`}
                style={{ padding: '14px 12px' }}
              >
                {/* Exercise Header */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--cobalt-bright)', letterSpacing: '-0.015em' }}>
                        {ex?.name ?? wex.exerciseId}
                      </h3>
                      {isInSuperset && (
                        <span className="chip" style={{ background: 'var(--cyan-dim)', color: 'var(--cyan)', borderColor: 'transparent', padding: '1px 7px', fontSize: 10 }}>
                          Superset
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {ex ? `${MUSCLE_LABELS[ex.primaryMuscle]} · ${EQUIPMENT_LABELS[ex.equipment]}` : 'Custom'} · Rest{' '}
                      <span className="mono">{wex.restSeconds}s</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    {ex?.videoUrl && (
                      <a
                        href={ex.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-icon"
                        style={{
                          width: 32,
                          height: 32,
                          minHeight: 32,
                          background: 'var(--cobalt-dim)',
                          borderColor: 'hsla(221, 96%, 56%, 0.35)',
                          color: 'var(--cobalt-bright)',
                        }}
                        aria-label={`Watch form video for ${ex.name}`}
                        title={ex.videoLabel ?? 'Watch Form Video'}
                      >
                        <PlayCircle size={15} />
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 32, height: 32, minHeight: 32 }}
                      onClick={() =>
                        setOpenNoteIds((prev) => ({ ...prev, [wex.id]: !prev[wex.id] }))
                      }
                      aria-label="Toggle exercise note"
                      title="Pinned exercise note"
                    >
                      <StickyNote size={14} color={wex.notes ? 'var(--amber)' : undefined} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 32, height: 32, minHeight: 32 }}
                      onClick={() => setOpenMenuId(openMenuId === wex.id ? null : wex.id)}
                      aria-label="Exercise options"
                    >
                      <MoreHorizontal size={16} />
                    </button>
                  </div>
                </div>

                {/* Inline Exercise Action Drawer */}
                {openMenuId === wex.id && (
                  <div
                    className="card-compact"
                    style={{
                      marginTop: 10,
                      background: 'var(--bg-input)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setSwapTarget(wex);
                          setOpenMenuId(null);
                        }}
                      >
                        <RefreshCw size={13} /> Swap Lift
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          const firstWeight = wex.sets.find((s) => s.weight)?.weight ?? (activeWorkout.unit === 'lbs' ? 185 : 80);
                          setWarmupTarget({
                            wexId: wex.id,
                            name: ex?.name ?? 'Exercise',
                            weight: firstWeight,
                          });
                          setOpenMenuId(null);
                        }}
                      >
                        <Flame size={13} /> Warm-Up Ramp
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          const firstWeight = wex.sets.find((s) => s.weight)?.weight ?? (activeWorkout.unit === 'lbs' ? 135 : 60);
                          setPlateCalcTarget({ weight: firstWeight, wexId: wex.id });
                          setOpenMenuId(null);
                        }}
                      >
                        <Calculator size={13} /> Plates
                      </button>
                      {exIndex < activeWorkout.exercises.length - 1 && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            toggleSupersetWithNext(wex.id);
                            setOpenMenuId(null);
                          }}
                        >
                          <Link2 size={13} /> {isLinkedNext ? 'Unlink Superset' : 'Superset w/ Next'}
                        </button>
                      )}
                      {exIndex > 0 && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => moveExerciseInActive(wex.id, 'up')}
                        >
                          <ArrowUp size={13} />
                        </button>
                      )}
                      {exIndex < activeWorkout.exercises.length - 1 && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => moveExerciseInActive(wex.id, 'down')}
                        >
                          <ArrowDown size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-danger-soft btn-sm"
                        onClick={() => {
                          removeExerciseFromActive(wex.id);
                          setOpenMenuId(null);
                        }}
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </div>

                    {/* Form Video Link Editor */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <span style={{ fontSize: 11.5, color: 'var(--text-secondary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Video size={12} color="var(--cobalt-bright)" /> Form Video Link
                      </span>
                      <input
                        type="url"
                        className="input"
                        style={{ minHeight: 34, fontSize: 12 }}
                        placeholder="Paste YouTube or video URL..."
                        value={ex?.videoUrl ?? ''}
                        onChange={(e) => setExerciseVideoUrl(wex.exerciseId, e.target.value)}
                      />
                    </div>

                    {/* Per-exercise Rest Timer Preset */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ fontSize: 11.5, color: 'var(--text-secondary)', fontWeight: 600 }}>
                        Rest Timer:
                      </span>
                      <div style={{ display: 'flex', gap: 5 }}>
                        {[30, 60, 75, 90, 120].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            className={`chip mono ${wex.restSeconds === sec ? 'chip-cobalt' : ''}`}
                            style={{ padding: '4px 8px', fontSize: 11 }}
                            onClick={() => updateExerciseRestSeconds(wex.id, sec)}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Smart Progressive Overload Nudge */}
                <div className={`overload-nudge ${overload.status}`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                    <TrendingUp size={14} style={{ flexShrink: 0 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 12 }}>{overload.headline}</div>
                      <div style={{ fontSize: 11, opacity: 0.85, lineHeight: 1.3 }}>{overload.detail}</div>
                    </div>
                  </div>
                  {overload.suggestedWeight !== null && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{
                        minHeight: 28,
                        padding: '0 9px',
                        fontSize: 11,
                        background: 'rgba(255,255,255,0.12)',
                        color: 'inherit',
                        flexShrink: 0,
                      }}
                      onClick={() =>
                        handleApplySuggestion(wex, overload.suggestedWeight, overload.suggestedReps)
                      }
                    >
                      Apply
                    </button>
                  )}
                </div>

                {/* Pinned Exercise Note */}
                {noteVisible && (
                  <input
                    className="input"
                    style={{ minHeight: 34, fontSize: 12.5, marginBottom: 10 }}
                    placeholder="Pinned note (seat height, grip, cue)..."
                    value={wex.notes ?? ''}
                    onChange={(e) => updateExerciseNote(wex.id, wex.exerciseId, e.target.value)}
                  />
                )}

                {/* Set Grid Header */}
                <div className={`set-grid-header ${showIntensity ? '' : 'no-rir'}`}>
                  <span>Set</span>
                  <span>Previous</span>
                  <span>{ex?.trackingType === 'assisted_bodyweight' ? `-Assist` : activeWorkout.unit.toUpperCase()}</span>
                  <span>{ex?.trackingType === 'duration' ? 'SEC' : 'REPS'}</span>
                  {showIntensity && <span>{settings.intensityMetric.toUpperCase()}</span>}
                  <span>✓</span>
                </div>

                {/* Set Rows */}
                {wex.sets.map((set, sIdx) => {
                  const meta = SET_TYPE_META[set.type];
                  if (meta.countsAsWorking) workingNum += 1;
                  const badgeText = meta.badge || String(workingNum);
                  const ghost = ghosts[sIdx];
                  const ghostLabel =
                    ghost && (ghost.weight !== null || ghost.reps !== null)
                      ? `${ghost.weight ?? 0}×${ghost.reps ?? 0}`
                      : '—';

                  const isTypeOpen =
                    setTypePicker?.wexId === wex.id && setTypePicker?.setId === set.id;

                  return (
                    <div key={set.id}>
                      <div className={`set-row ${showIntensity ? '' : 'no-rir'} ${set.completed ? 'completed' : ''}`}>
                        <button
                          type="button"
                          className="set-badge-btn"
                          style={{ color: meta.colorVar }}
                          onClick={() =>
                            setSetTypePicker(isTypeOpen ? null : { wexId: wex.id, setId: set.id })
                          }
                          title="Tap to change set type or delete"
                        >
                          {badgeText}
                        </button>

                        <button
                          type="button"
                          className="set-prev-text"
                          onClick={() => {
                            if (ghost) {
                              updateSet(wex.id, set.id, {
                                weight: ghost.weight ?? set.weight,
                                reps: ghost.reps ?? set.reps,
                              });
                            }
                          }}
                          title="Tap to copy previous set"
                        >
                          {ghostLabel}
                        </button>

                        <input
                          type="number"
                          inputMode="decimal"
                          className="set-cell-input"
                          placeholder={ghost?.weight !== null && ghost?.weight !== undefined ? String(ghost.weight) : '0'}
                          value={set.weight ?? ''}
                          onChange={(e) =>
                            updateSet(wex.id, set.id, {
                              weight: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          aria-label={`Set ${sIdx + 1} weight`}
                        />

                        <input
                          type="number"
                          inputMode="numeric"
                          className="set-cell-input"
                          placeholder={ghost?.reps !== null && ghost?.reps !== undefined ? String(ghost.reps) : '0'}
                          value={set.reps ?? ''}
                          onChange={(e) =>
                            updateSet(wex.id, set.id, {
                              reps: e.target.value === '' ? null : Number(e.target.value),
                            })
                          }
                          aria-label={`Set ${sIdx + 1} reps`}
                        />

                        {showIntensity && (
                          <input
                            type="number"
                            inputMode="decimal"
                            className="set-cell-input"
                            style={{ fontSize: 13 }}
                            placeholder={settings.intensityMetric === 'rir' ? '2' : '8'}
                            value={
                              settings.intensityMetric === 'rir'
                                ? set.rir ?? ''
                                : set.rpe ?? ''
                            }
                            onChange={(e) => {
                              const val = e.target.value === '' ? null : Number(e.target.value);
                              if (settings.intensityMetric === 'rir') {
                                updateSet(wex.id, set.id, {
                                  rir: val,
                                  rpe: val !== null ? Math.max(5, Math.min(10, 10 - val)) : null,
                                });
                              } else {
                                updateSet(wex.id, set.id, {
                                  rpe: val,
                                  rir: val !== null ? Math.max(0, 10 - val) : null,
                                });
                              }
                            }}
                            aria-label={`Set ${sIdx + 1} ${settings.intensityMetric}`}
                          />
                        )}

                        <button
                          type="button"
                          className={`set-check-btn ${set.completed ? 'done' : ''}`}
                          onClick={() => toggleSetComplete(wex.id, set.id)}
                          aria-label={`Mark set ${sIdx + 1} complete`}
                        >
                          <Check size={18} strokeWidth={3} />
                        </button>
                      </div>

                      {/* Inline Set Type Selector Popover */}
                      {isTypeOpen && (
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 5,
                            padding: '6px 6px 8px',
                            marginBottom: 6,
                            background: 'var(--bg-input)',
                            borderRadius: 10,
                            alignItems: 'center',
                          }}
                        >
                          {(['normal', 'warmup', 'drop', 'failure', 'myo'] as SetType[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              className={`chip ${set.type === st ? 'chip-cobalt' : ''}`}
                              style={{ padding: '4px 9px', fontSize: 11 }}
                              onClick={() => {
                                updateSet(wex.id, set.id, { type: st });
                                setSetTypePicker(null);
                              }}
                            >
                              {SET_TYPE_META[st].badge ? `${SET_TYPE_META[st].badge} · ` : ''}
                              {SET_TYPE_META[st].label}
                            </button>
                          ))}
                          <button
                            type="button"
                            className="chip chip-danger"
                            style={{ marginLeft: 'auto', padding: '4px 9px', fontSize: 11 }}
                            onClick={() => {
                              deleteSet(wex.id, set.id);
                              setSetTypePicker(null);
                            }}
                          >
                            <Trash2 size={11} /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  className="btn btn-secondary btn-sm btn-block"
                  style={{ marginTop: 8 }}
                  onClick={() => addSetToExercise(wex.id)}
                >
                  <Plus size={14} /> Add Set
                </button>
              </div>
            );
          })
        )}

        {/* Bottom Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
          <button
            id="active-add-exercise-btn"
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => setShowAddPicker(true)}
          >
            <Plus size={17} /> Add Exercise
          </button>

          {!confirmDiscard ? (
            <button
              type="button"
              className="btn btn-danger-soft btn-block"
              onClick={() => setConfirmDiscard(true)}
            >
              Discard Workout
            </button>
          ) : (
            <div className="card-compact" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--danger)' }}>
                Discard all logged sets?
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmDiscard(false)}>
                  Keep
                </button>
                <button type="button" className="btn btn-danger-soft btn-sm" onClick={discardActiveWorkout}>
                  Discard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating Rest Timer Dock */}
      <RestTimerDock />

      {/* Modals */}
      {showAddPicker && (
        <ExercisePickerModal
          title="Add Exercise to Session"
          onSelect={(ex) => addExerciseToActive(ex.id)}
          onClose={() => setShowAddPicker(false)}
        />
      )}

      {swapTarget && (
        <ExercisePickerModal
          title="Swap Exercise"
          initialMuscle={exMap.get(swapTarget.exerciseId)?.primaryMuscle ?? 'all'}
          onSelect={(ex) => swapExerciseInActive(swapTarget.id, ex.id)}
          onClose={() => setSwapTarget(null)}
        />
      )}

      {plateCalcTarget && (
        <PlateCalculatorModal
          initialWeight={plateCalcTarget.weight}
          unit={activeWorkout.unit}
          defaultBarWeight={barWeight}
          onClose={() => setPlateCalcTarget(null)}
        />
      )}

      {warmupTarget && (
        <WarmupGeneratorModal
          exerciseName={warmupTarget.name}
          initialWorkingWeight={warmupTarget.weight}
          unit={activeWorkout.unit}
          barWeight={barWeight}
          onInsert={(warmups) => insertWarmupSets(warmupTarget.wexId, warmups)}
          onClose={() => setWarmupTarget(null)}
        />
      )}

      {/* Finish Workout Sheet */}
      {showFinishSheet && (
        <div className="modal-backdrop" onClick={() => setShowFinishSheet(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Finish Workout?</h2>
              <button type="button" className="btn-icon" onClick={() => setShowFinishSheet(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="stat-grid" style={{ marginBottom: 16 }}>
                <div className="stat-tile" style={{ textAlign: 'center' }}>
                  <div className="stat-value">{formatElapsed(elapsedSec)}</div>
                  <div className="stat-label">Elapsed</div>
                </div>
                <div className="stat-tile" style={{ textAlign: 'center' }}>
                  <div className="stat-value">{activeWorkout.completedSets}</div>
                  <div className="stat-label">Checked Sets</div>
                </div>
                <div className="stat-tile" style={{ textAlign: 'center' }}>
                  <div className="stat-value">
                    {activeWorkout.totalVolume >= 1000
                      ? `${(activeWorkout.totalVolume / 1000).toFixed(1)}k`
                      : activeWorkout.totalVolume}
                  </div>
                  <div className="stat-label">Vol ({activeWorkout.unit})</div>
                </div>
              </div>

              {activeWorkout.completedSets === 0 && (
                <div
                  className="card-compact"
                  style={{
                    marginBottom: 14,
                    background: 'var(--amber-dim)',
                    borderColor: 'hsla(38, 95%, 56%, 0.35)',
                    color: 'var(--amber)',
                    fontSize: 12.5,
                  }}
                >
                  Tip: Tap the ✓ checkmarks next to your sets before finishing so they get saved into your history and PRs.
                </div>
              )}

              <div style={{ marginBottom: 14 }}>
                <label className="field-label" htmlFor="session-notes-input">
                  Session Notes (Optional)
                </label>
                <textarea
                  id="session-notes-input"
                  className="textarea"
                  placeholder="Energy, pump, sleep, joint feel..."
                  value={finishNotes}
                  onChange={(e) => setFinishNotes(e.target.value)}
                />
              </div>

              {activeWorkout.routineId && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: 13.5,
                    marginBottom: 18,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={updateTemplate}
                    onChange={(e) => setUpdateTemplate(e.target.checked)}
                    style={{ width: 18, height: 18, accentColor: 'var(--cobalt)' }}
                  />
                  <span>Save exercise & set count changes back to routine template</span>
                </label>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setShowFinishSheet(false)}
                >
                  Keep Lifting
                </button>
                <button
                  id="confirm-finish-workout-btn"
                  type="button"
                  className="btn btn-emerald"
                  style={{ flex: 2 }}
                  onClick={() => {
                    finishActiveWorkout({ updateTemplate, notes: finishNotes });
                    setShowFinishSheet(false);
                  }}
                >
                  Save Session
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
