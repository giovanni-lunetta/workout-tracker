import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calculator,
  Check,
  ChevronDown,
  Flame,
  Layers,
  Link2,
  MapPin,
  MoreHorizontal,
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
import { SmartNumInput } from '../components/SmartNumInput';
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
  const supersetNextHint = useStore((s) => s.supersetNextHint);
  const gyms = useStore((s) => s.gyms) ?? [];
  const customExercises = useStore((s) => s.customExercises);
  const exerciseVideoUrls = useStore((s) => s.exerciseVideoUrls);
  const getAllExercises = useStore((s) => s.getAllExercises);

  const setShowActiveWorkoutScreen = useStore((s) => s.setShowActiveWorkoutScreen);
  const updateActiveWorkoutName = useStore((s) => s.updateActiveWorkoutName);
  const setActiveWorkoutGym = useStore((s) => s.setActiveWorkoutGym);
  const addGym = useStore((s) => s.addGym);
  const clearSupersetHint = useStore((s) => s.clearSupersetHint);
  const addExerciseToActive = useStore((s) => s.addExerciseToActive);
  const swapExerciseInActive = useStore((s) => s.swapExerciseInActive);
  const removeExerciseFromActive = useStore((s) => s.removeExerciseFromActive);
  const moveExerciseInActive = useStore((s) => s.moveExerciseInActive);
  const toggleSupersetWithNext = useStore((s) => s.toggleSupersetWithNext);
  const updateExerciseRestSeconds = useStore((s) => s.updateExerciseRestSeconds);
  const updateExerciseNote = useStore((s) => s.updateExerciseNote);
  const setExerciseVideoUrl = useStore((s) => s.setExerciseVideoUrl);
  const addSetToExercise = useStore((s) => s.addSetToExercise);
  const addDropSetAfter = useStore((s) => s.addDropSetAfter);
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
  const [showGymDrawer, setShowGymDrawer] = useState(false);
  const [newGymDraft, setNewGymDraft] = useState('');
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
  const showIntensitySetting = settings.intensityMetric !== 'off';
  const barWeight = settings.unit === 'lbs' ? settings.barbellWeightLbs : settings.barbellWeightKg;

  const handleApplySuggestion = (wex: WorkoutExercise, weight: number | null, reps: number | null) => {
    wex.sets.forEach((s) => {
      if (!s.completed && s.type === 'normal') {
        updateSet(wex.id, s.id, {
          weight: weight !== null ? weight : s.weight,
          reps: reps !== null ? reps : s.reps,
        });
      }
    });
  };

  const handleApplyPlateWeight = (wexId: string, weight: number) => {
    const wex = activeWorkout.exercises.find((e) => e.id === wexId);
    if (!wex) return;
    wex.sets.forEach((s) => {
      if (!s.completed && s.type !== 'warmup') {
        updateSet(wexId, s.id, { weight });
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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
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
              minHeight: 32,
              flex: 1,
            }}
            aria-label="Workout Name"
          />
          <button
            type="button"
            className="chip chip-cobalt"
            style={{ padding: '5px 10px', flexShrink: 0 }}
            onClick={() => setShowGymDrawer((v) => !v)}
            title="Switch gym location"
          >
            <MapPin size={12} />
            {activeWorkout.gymName ?? 'Main Gym'}
          </button>
        </div>

        {/* Inline Gym Switcher Drawer */}
        {showGymDrawer && (
          <div className="card-compact" style={{ marginBottom: 14, background: 'var(--bg-card)' }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
              Switch Gym (keeps machine weights & previous sets separate per gym)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              {gyms.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`chip ${activeWorkout.gymId === g.id ? 'chip-cobalt' : ''}`}
                  style={{ padding: '6px 10px' }}
                  onClick={() => {
                    setActiveWorkoutGym(g.id);
                    setShowGymDrawer(false);
                  }}
                >
                  <MapPin size={11} /> {g.name}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="input"
                style={{ minHeight: 34, fontSize: 12.5, flex: 1 }}
                placeholder="New gym name (e.g., Travel Gym)..."
                value={newGymDraft}
                onChange={(e) => setNewGymDraft(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!newGymDraft.trim()}
                onClick={() => {
                  addGym(newGymDraft);
                  setNewGymDraft('');
                  setShowGymDrawer(false);
                }}
              >
                Add
              </button>
            </div>
          </div>
        )}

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
            const isDuration = ex?.trackingType === 'duration';
            const isBodyweight = ex?.trackingType === 'bodyweight_reps';
            const isAssisted = ex?.trackingType === 'assisted_bodyweight';

            const ghosts = getPreviousGhostsForExercise(wex.exerciseId, workouts, activeWorkout.gymId);
            const overload = computeOverloadRecommendation(
              ex,
              workouts,
              activeWorkout.unit,
              wex.targetRepMin ?? 8,
              wex.targetRepMax ?? 12,
              wex.targetRir ?? 2,
              activeWorkout.gymId
            );
            const prevEx = activeWorkout.exercises[exIndex - 1];
            const nextEx = activeWorkout.exercises[exIndex + 1];
            const isLinkedNext = !!wex.supersetGroupId && nextEx?.supersetGroupId === wex.supersetGroupId;
            const isLinkedPrev = !!wex.supersetGroupId && prevEx?.supersetGroupId === wex.supersetGroupId;
            const isInSuperset = isLinkedNext || isLinkedPrev;
            const noteVisible = openNoteIds[wex.id] || Boolean(wex.notes);

            // Timed exercises never show RIR or Weight columns
            const showIntensity = showIntensitySetting && !isDuration;
            const gridClass = isDuration ? 'duration-only' : showIntensity ? '' : 'no-rir';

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
                          {isLinkedNext ? 'Superset A · No rest after' : `Superset B · Rest ${wex.restSeconds}s`}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {ex ? `${MUSCLE_LABELS[ex.primaryMuscle]} · ${EQUIPMENT_LABELS[ex.equipment]}` : 'Custom'}
                      {!isLinkedNext && (
                        <>
                          {' · Rest '}
                          <span className="mono">{wex.restSeconds}s</span>
                        </>
                      )}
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
                        title={ex.videoLabel ?? 'Form Video'}
                      >
                        <Video size={14} />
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
                      {!isDuration && (
                        <>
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
                        </>
                      )}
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
                        title="Removes from this session only (keeps routine template intact)"
                      >
                        <Trash2 size={13} /> Skip Today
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
                  {(overload.suggestedWeight !== null || isDuration) && overload.suggestedReps !== null && (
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
                    placeholder="Pinned note (seat height, Smith bar weight, cue)..."
                    value={wex.notes ?? ''}
                    onChange={(e) => updateExerciseNote(wex.id, wex.exerciseId, e.target.value)}
                  />
                )}

                {/* Set Grid Header */}
                <div className={`set-grid-header ${gridClass}`}>
                  <span>Set</span>
                  <span>Previous</span>
                  {!isDuration && (
                    <span>
                      {isAssisted ? '-Assist' : isBodyweight ? `+${activeWorkout.unit.toUpperCase()}` : activeWorkout.unit.toUpperCase()}
                    </span>
                  )}
                  <span>{isDuration ? 'SEC' : 'REPS'}</span>
                  {showIntensity && <span>{settings.intensityMetric.toUpperCase()}</span>}
                  <span>✓</span>
                </div>

                {/* Set Rows */}
                {wex.sets.map((set, sIdx) => {
                  const meta = SET_TYPE_META[set.type];
                  if (meta.countsAsWorking && set.type !== 'drop') workingNum += 1;
                  const badgeText = meta.badge || String(workingNum);
                  const ghost = ghosts[sIdx];
                  const ghostLabel =
                    ghost && (ghost.weight !== null || ghost.reps !== null)
                      ? isDuration
                        ? `${ghost.reps ?? ghost.durationSec ?? 0}s`
                        : isBodyweight && (!ghost.weight || ghost.weight === 0)
                          ? `BW×${ghost.reps ?? 0}`
                          : `${ghost.weight ?? 0}×${ghost.reps ?? 0}`
                      : '—';

                  const isTypeOpen =
                    setTypePicker?.wexId === wex.id && setTypePicker?.setId === set.id;

                  // Hide RIR input for Warm-up, Drop, and Failure sets (clean dash instead)
                  const showRowIntensityInput =
                    showIntensity && set.type !== 'warmup' && set.type !== 'drop' && set.type !== 'failure';

                  return (
                    <div key={set.id}>
                      <div
                        className={`set-row ${gridClass} ${set.completed ? 'completed' : ''}`}
                        style={set.type === 'drop' ? { borderLeft: '2px solid var(--cyan)', paddingLeft: 4 } : undefined}
                      >
                        <button
                          type="button"
                          className="set-badge-btn"
                          style={{ color: meta.colorVar }}
                          onClick={() =>
                            setSetTypePicker(isTypeOpen ? null : { wexId: wex.id, setId: set.id })
                          }
                          title="Tap to change set type, add drop set, or delete"
                        >
                          {badgeText}
                        </button>

                        <button
                          type="button"
                          className="set-prev-text"
                          onClick={() => {
                            if (ghost) {
                              updateSet(wex.id, set.id, {
                                weight: isDuration ? null : ghost.weight ?? set.weight,
                                reps: ghost.reps ?? set.reps,
                              });
                            }
                          }}
                          title="Tap to copy previous set"
                        >
                          {ghostLabel}
                        </button>

                        {!isDuration && (
                          <SmartNumInput
                            value={set.weight}
                            decimal
                            placeholder={
                              isBodyweight
                                ? 'BW'
                                : ghost?.weight !== null && ghost?.weight !== undefined
                                  ? String(ghost.weight)
                                  : '0'
                            }
                            ariaLabel={`Set ${sIdx + 1} weight`}
                            onCommit={(val) => updateSet(wex.id, set.id, { weight: val })}
                          />
                        )}

                        <SmartNumInput
                          value={set.reps}
                          placeholder={
                            ghost?.reps !== null && ghost?.reps !== undefined ? String(ghost.reps) : '0'
                          }
                          ariaLabel={`Set ${sIdx + 1} ${isDuration ? 'seconds' : 'reps'}`}
                          onCommit={(val) => updateSet(wex.id, set.id, { reps: val })}
                        />

                        {showIntensity &&
                          (showRowIntensityInput ? (
                            <SmartNumInput
                              value={settings.intensityMetric === 'rir' ? set.rir : set.rpe}
                              decimal
                              style={{ fontSize: 13 }}
                              placeholder={settings.intensityMetric === 'rir' ? '2' : '8'}
                              ariaLabel={`Set ${sIdx + 1} ${settings.intensityMetric}`}
                              onCommit={(val) => {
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
                            />
                          ) : (
                            <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              —
                            </span>
                          ))}

                        <button
                          type="button"
                          className={`set-check-btn ${set.completed ? 'done' : ''}`}
                          onClick={() => toggleSetComplete(wex.id, set.id)}
                          aria-label={`Mark set ${sIdx + 1} complete`}
                        >
                          <Check size={18} strokeWidth={3} />
                        </button>
                      </div>

                      {/* Inline Set Type Selector & Drop Set Helper Popover */}
                      {isTypeOpen && (
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 5,
                            padding: '7px 7px 8px',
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
                                updateSet(wex.id, set.id, {
                                  type: st,
                                  rir: st === 'warmup' || st === 'drop' || st === 'failure' ? null : set.rir,
                                });
                                setSetTypePicker(null);
                              }}
                            >
                              {SET_TYPE_META[st].badge ? `${SET_TYPE_META[st].badge} · ` : ''}
                              {SET_TYPE_META[st].label}
                            </button>
                          ))}
                          {!isDuration && (
                            <button
                              type="button"
                              className="chip"
                              style={{
                                background: 'var(--cyan-dim)',
                                color: 'var(--cyan)',
                                borderColor: 'transparent',
                                padding: '4px 9px',
                                fontSize: 11,
                              }}
                              onClick={() => {
                                addDropSetAfter(wex.id, set.id);
                                setSetTypePicker(null);
                              }}
                            >
                              <Layers size={11} /> + Drop Below
                            </button>
                          )}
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

                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 2 }}
                    onClick={() => addSetToExercise(wex.id, 'normal')}
                  >
                    <Plus size={14} /> Add Set
                  </button>
                  {!isDuration && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, color: 'var(--amber)' }}
                      onClick={() => addSetToExercise(wex.id, 'warmup')}
                    >
                      <Flame size={13} /> + Warm-Up
                    </button>
                  )}
                </div>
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

      {/* Superset Next Cue Dock (shown after Exercise A instead of interrupting with a rest timer) */}
      {!restTimer.active && supersetNextHint && (
        <div
          className="rest-dock"
          style={{
            borderColor: 'hsla(192, 92%, 52%, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                background: 'var(--cyan-dim)',
                color: 'var(--cyan)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ArrowRight size={17} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 11, color: 'var(--cyan)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Superset · Move Immediately
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Next: {supersetNextHint.nextExerciseName}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                Rest {supersetNextHint.restAfterSec}s starts after you check off Exercise B
              </div>
            </div>
          </div>
          <button type="button" className="btn-icon" onClick={clearSupersetHint} aria-label="Dismiss hint">
            <X size={15} />
          </button>
        </div>
      )}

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
          recommendedIds={exMap.get(swapTarget.exerciseId)?.approvedSwaps ?? []}
          onSelect={(ex) => swapExerciseInActive(swapTarget.id, ex.id)}
          onClose={() => setSwapTarget(null)}
        />
      )}

      {plateCalcTarget && (
        <PlateCalculatorModal
          initialWeight={plateCalcTarget.weight}
          unit={activeWorkout.unit}
          defaultBarWeight={barWeight}
          onApplyWeight={
            plateCalcTarget.wexId
              ? (w) => handleApplyPlateWeight(plateCalcTarget.wexId!, w)
              : undefined
          }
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
                  placeholder="Energy, pump, machine notes, joint feel..."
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
                  <span>Update routine template with today's exercise changes (leave unchecked to keep template unchanged)</span>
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
