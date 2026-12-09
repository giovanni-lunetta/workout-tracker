import { useEffect, useMemo, useRef, useState } from 'react';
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
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Square,
  StickyNote,
  Timer,
  Trash2,
  TrendingUp,
  Video,
  X,
} from 'lucide-react';
import { playRestCompleteChime } from '../adapters/sound';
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
  const [editingNoteIds, setEditingNoteIds] = useState<Record<string, boolean>>({});
  const [setTypePicker, setSetTypePicker] = useState<{ wexId: string; setId: string } | null>(null);
  const [showGymDrawer, setShowGymDrawer] = useState(false);
  const [newGymDraft, setNewGymDraft] = useState('');
  const [showFinishSheet, setShowFinishSheet] = useState(false);
  const [finishNotes, setFinishNotes] = useState('');
  const [updateTemplate, setUpdateTemplate] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  // Inline isometric hold countdown timer for timed exercises (McGill Big 3, Copenhagen Plank, etc.)
  const [holdTimer, setHoldTimer] = useState<{ wexId: string; endsAt: number; totalSec: number } | null>(null);
  const holdChimedRef = useRef<number>(0);

  const exMap = useMemo(
    () => new Map(getAllExercises().map((e) => [e.id, e])),
    [getAllExercises, customExercises, exerciseVideoUrls]
  );

  // Compute readable superset pair codes (1A/1B, 2A/2B...)
  const supersetMeta = useMemo(() => {
    const exercises = activeWorkout?.exercises ?? [];
    const groupNumbers = new Map<string, number>();
    const groupCounts = new Map<string, number>();
    let nextNum = 1;
    return exercises.map((wex, idx) => {
      const prev = exercises[idx - 1];
      const next = exercises[idx + 1];
      const isLinkedNext = !!wex.supersetGroupId && next?.supersetGroupId === wex.supersetGroupId;
      const isLinkedPrev = !!wex.supersetGroupId && prev?.supersetGroupId === wex.supersetGroupId;
      if (!wex.supersetGroupId || (!isLinkedNext && !isLinkedPrev)) {
        return { code: null as string | null, isLinkedNext: false, isLinkedPrev: false };
      }
      if (!groupNumbers.has(wex.supersetGroupId)) {
        groupNumbers.set(wex.supersetGroupId, nextNum++);
      }
      const num = groupNumbers.get(wex.supersetGroupId)!;
      const count = groupCounts.get(wex.supersetGroupId) ?? 0;
      groupCounts.set(wex.supersetGroupId, count + 1);
      return { code: `${num}${String.fromCharCode(65 + count)}`, isLinkedNext, isLinkedPrev };
    });
  }, [activeWorkout?.exercises]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!holdTimer) return;
    if (now >= holdTimer.endsAt && holdChimedRef.current !== holdTimer.endsAt) {
      holdChimedRef.current = holdTimer.endsAt;
      playRestCompleteChime(settings.soundEnabled);
      setHoldTimer(null);
    }
  }, [holdTimer, now, settings.soundEnabled]);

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
  const setsLabel = activeWorkout.completedSets === 1 ? 'set' : 'sets';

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
          <div className="mono" style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--cobalt-bright)' }}>
            {formatElapsed(elapsedSec)}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
            {activeWorkout.completedSets} {setsLabel} · {activeWorkout.totalVolume.toLocaleString()} {activeWorkout.unit}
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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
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
                placeholder="e.g., Home, Travel Gym"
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
            const ss = supersetMeta[exIndex];
            const isInSuperset = Boolean(ss.code);
            const isEditingNote = Boolean(editingNoteIds[wex.id]);

            // Timed exercises never show RIR or Weight columns
            const showIntensity = showIntensitySetting && !isDuration;
            const gridClass = isDuration ? 'duration-only' : showIntensity ? '' : 'no-rir';
            const canApplyOverload =
              overload.suggestedWeight !== null ||
              (isDuration && overload.suggestedReps !== null && overload.status !== 'baseline');

            const isHoldActive = holdTimer?.wexId === wex.id;
            const holdRemainingSec = isHoldActive
              ? Math.max(0, Math.ceil((holdTimer.endsAt - now) / 1000))
              : 0;
            const defaultHoldSec = wex.sets.find((s) => !s.completed)?.reps ?? wex.targetRepMin ?? 10;

            let workingNum = 0;

            return (
              <div
                key={wex.id}
                className={`card exercise-card ${isInSuperset ? 'in-superset' : ''}`}
                style={{
                  padding: '14px 12px',
                  marginBottom: ss.isLinkedNext ? 6 : 14,
                }}
              >
                {/* Exercise Header */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7 }}>
                      {ss.code && (
                        <span
                          className="mono"
                          style={{
                            background: 'var(--cyan-dim)',
                            color: 'var(--cyan)',
                            padding: '2px 7px',
                            borderRadius: 6,
                            fontSize: 10.5,
                            fontWeight: 700,
                            flexShrink: 0,
                            marginTop: 1,
                          }}
                        >
                          {ss.code}
                        </span>
                      )}
                      <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: 'var(--cobalt-bright)', letterSpacing: '-0.015em', lineHeight: 1.28 }}>
                        {ex?.name ?? wex.exerciseId}
                      </h3>
                    </div>

                    {/* Single clean metadata line — zero duplicate rest info */}
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                      {ex ? `${MUSCLE_LABELS[ex.primaryMuscle]} · ${EQUIPMENT_LABELS[ex.equipment]}` : 'Custom'}
                      {' · '}
                      {ss.isLinkedNext ? (
                        <span style={{ color: 'var(--cyan)' }}>No rest → next lift</span>
                      ) : (
                        <span>
                          Rest <span className="mono">{wex.restSeconds}s</span>
                        </span>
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
                          width: 30,
                          height: 30,
                          minHeight: 30,
                          background: 'var(--cobalt-dim)',
                          borderColor: 'hsla(221, 96%, 56%, 0.3)',
                          color: 'var(--cobalt-bright)',
                        }}
                        aria-label={`Watch form video for ${ex.name}`}
                        title={ex.videoLabel ?? 'Form Video'}
                      >
                        <Video size={13} />
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn-icon"
                      style={{
                        width: 30,
                        height: 30,
                        minHeight: 30,
                        color: isEditingNote ? 'var(--cobalt-bright)' : undefined,
                      }}
                      onClick={() =>
                        setEditingNoteIds((prev) => ({ ...prev, [wex.id]: !prev[wex.id] }))
                      }
                      aria-label="Edit exercise note"
                      title="Edit pinned exercise note"
                    >
                      <StickyNote size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 30, height: 30, minHeight: 30 }}
                      onClick={() => setOpenMenuId(openMenuId === wex.id ? null : wex.id)}
                      aria-label="Exercise options"
                    >
                      <MoreHorizontal size={15} />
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
                          <Link2 size={13} /> {ss.isLinkedNext ? 'Unlink Superset' : 'Superset w/ Next'}
                        </button>
                      )}
                      {exIndex > 0 && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => moveExerciseInActive(wex.id, 'up')}
                          aria-label="Move exercise up"
                        >
                          <ArrowUp size={13} />
                        </button>
                      )}
                      {exIndex < activeWorkout.exercises.length - 1 && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => moveExerciseInActive(wex.id, 'down')}
                          aria-label="Move exercise down"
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
                      <div style={{ fontSize: 11, opacity: 0.88, lineHeight: 1.35 }}>{overload.detail}</div>
                    </div>
                  </div>
                  {canApplyOverload && (
                    <button
                      type="button"
                      className="overload-apply-btn"
                      onClick={() =>
                        handleApplySuggestion(wex, overload.suggestedWeight, overload.suggestedReps)
                      }
                    >
                      Apply
                    </button>
                  )}
                </div>

                {/* Multi-Line Wrapped Form Cue / Pinned Exercise Note */}
                {isEditingNote ? (
                  <div style={{ marginBottom: 10 }}>
                    <textarea
                      className="textarea"
                      style={{ minHeight: 62, fontSize: 12.5, lineHeight: 1.45 }}
                      placeholder="Pinned cue, seat height, or machine setup note..."
                      value={wex.notes ?? ''}
                      onChange={(e) => updateExerciseNote(wex.id, wex.exerciseId, e.target.value)}
                      autoFocus
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 5 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ minHeight: 28, fontSize: 11.5 }}
                        onClick={() => setEditingNoteIds((prev) => ({ ...prev, [wex.id]: false }))}
                      >
                        Done
                      </button>
                    </div>
                  </div>
                ) : wex.notes ? (
                  <button
                    type="button"
                    className="exercise-cue-box"
                    onClick={() => setEditingNoteIds((prev) => ({ ...prev, [wex.id]: true }))}
                    title="Tap to edit note"
                  >
                    <span style={{ flex: 1 }}>{wex.notes}</span>
                    <Pencil size={12} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 2 }} />
                  </button>
                ) : null}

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
                            <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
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

                      {/* Two-Row Clean Set Type & Action Popover */}
                      {isTypeOpen && (
                        <div
                          style={{
                            padding: '8px',
                            marginBottom: 6,
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: 10,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                          }}
                        >
                          {/* Row 1: Set Type Selection */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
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
                          </div>

                          {/* Row 2: Dedicated Actions Bar */}
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              paddingTop: 7,
                              borderTop: '1px solid var(--border-subtle)',
                            }}
                          >
                            {!isDuration ? (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ minHeight: 30, padding: '0 10px', fontSize: 11.5, color: 'var(--cyan)' }}
                                onClick={() => {
                                  addDropSetAfter(wex.id, set.id);
                                  setSetTypePicker(null);
                                }}
                              >
                                <Layers size={12} /> + Drop Set Below
                              </button>
                            ) : (
                              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Timed set</span>
                            )}
                            <button
                              type="button"
                              className="btn btn-danger-soft btn-sm"
                              style={{ minHeight: 30, padding: '0 10px', fontSize: 11.5 }}
                              onClick={() => {
                                deleteSet(wex.id, set.id);
                                setSetTypePicker(null);
                              }}
                            >
                              <Trash2 size={12} /> Delete Set
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Card Footer: Add Set + Warm-Up (or Inline Hold Timer for Duration lifts) */}
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 2 }}
                    onClick={() => addSetToExercise(wex.id, 'normal')}
                  >
                    <Plus size={14} /> Add Set
                  </button>
                  {isDuration ? (
                    <button
                      type="button"
                      className={`btn btn-sm mono ${isHoldActive ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ flex: 1.3, color: isHoldActive ? '#ffffff' : 'var(--cobalt-bright)' }}
                      onClick={() => {
                        if (isHoldActive) {
                          setHoldTimer(null);
                        } else {
                          const sec = Math.max(5, defaultHoldSec);
                          setHoldTimer({ wexId: wex.id, endsAt: Date.now() + sec * 1000, totalSec: sec });
                        }
                      }}
                    >
                      {isHoldActive ? (
                        <>
                          <Square size={12} fill="currentColor" /> {holdRemainingSec}s
                        </>
                      ) : (
                        <>
                          <Play size={12} fill="currentColor" /> {defaultHoldSec}s Hold
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, color: 'var(--amber)' }}
                      onClick={() => addSetToExercise(wex.id, 'warmup')}
                    >
                      <Flame size={13} /> Warm-Up
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Bottom Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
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
              className="btn btn-danger-ghost btn-sm"
              style={{ alignSelf: 'center', marginTop: 8, padding: '0 16px' }}
              onClick={() => setConfirmDiscard(true)}
            >
              Discard Workout
            </button>
          ) : (
            <div className="card-compact" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 4 }}>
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

      {/* Superset Next Cue Dock (clean full-name display) */}
      {!restTimer.active && supersetNextHint && (
        <div
          className="rest-dock"
          style={{
            borderColor: 'hsla(192, 92%, 56%, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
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
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 10.5, color: 'var(--cyan)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Superset · Next Up
              </div>
              <div className="clamp-2" style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                {supersetNextHint.nextExerciseName}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 1 }}>
                {supersetNextHint.restAfterSec}s rest starts after this set
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn-icon"
            style={{ width: 32, height: 32, minHeight: 32, flexShrink: 0 }}
            onClick={clearSupersetHint}
            aria-label="Dismiss hint"
          >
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
            <div className="modal-body has-footer">
              <div className="stat-grid" style={{ marginBottom: 16 }}>
                <div className="stat-tile" style={{ textAlign: 'center' }}>
                  <div className="stat-value">{formatElapsed(elapsedSec)}</div>
                  <div className="stat-label">Elapsed</div>
                </div>
                <div className="stat-tile" style={{ textAlign: 'center' }}>
                  <div className="stat-value">{activeWorkout.completedSets}</div>
                  <div className="stat-label">Checked {setsLabel}</div>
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

              <div style={{ marginBottom: 16 }}>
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
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>Update routine template</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 1 }}>
                      Keep off to save skipped or swapped lifts for today only
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={updateTemplate}
                    className="toggle-switch"
                    onClick={() => setUpdateTemplate((v) => !v)}
                    aria-label="Update routine template"
                  >
                    <span className="toggle-switch-knob" />
                  </button>
                </div>
              )}
            </div>

            <div className="modal-footer">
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
      )}
    </div>
  );
}
