import { create } from 'zustand';
import { webStorageAdapter } from '../adapters/indexedDbStorage';
import { playSetCheckClick } from '../adapters/sound';
import { annotateSessionPRs, computeSessionTotals } from '../core/analytics';
import { importWorkoutsFromCSV, parseFullBackupJSON } from '../core/csvPortability';
import { BUILT_IN_EXERCISES } from '../core/exercises';
import {
  getPreviousGhostsForExercise,
  getWorkingGhosts,
  matchGhostsToSets,
} from '../core/progression';
import {
  createDemoHistory,
  createStabilityBlueprintSplit,
  createStarterSplits,
  isDemoBodyMetricId,
  isDemoWorkoutId,
  STABILITY_BLUEPRINT_SPLIT_ID,
} from '../core/starterSplits';
import type {
  AppSettings,
  BodyMetricEntry,
  Exercise,
  GymProfile,
  RepForgePersistedState,
  RestTimerState,
  RoutineTemplate,
  SetEntry,
  SetType,
  WorkoutExercise,
  WorkoutSession,
  WorkoutSplit,
} from '../core/types';
import type { WarmupSetSuggestion } from '../core/calculators';

export type NavTab = 'today' | 'splits' | 'history' | 'progress' | 'more';

const DEFAULT_GYMS: GymProfile[] = [
  { id: 'gym_main', name: 'Main Gym' },
];

const DEFAULT_SETTINGS: AppSettings = {
  unit: 'lbs',
  defaultRestSeconds: 90,
  barbellWeightLbs: 45,
  barbellWeightKg: 20,
  intensityMetric: 'rir',
  autoStartRestTimer: true,
  soundEnabled: true,
  keepScreenAwake: true,
  weeklyGoalWorkouts: 6,
};

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function getDefaultPersistedState(): RepForgePersistedState {
  return {
    version: 3,
    settings: { ...DEFAULT_SETTINGS },
    customExercises: [],
    splits: createStarterSplits(),
    workouts: [],
    activeWorkout: null,
    bodyMetrics: [],
    exerciseNotes: {},
    exerciseVideoUrls: {},
    gyms: [...DEFAULT_GYMS],
    activeGymId: 'gym_main',
  };
}

/** Local-midnight timestamp for a YYYY-MM-DD date (Date.parse would read it as UTC midnight). */
function localDateTimestamp(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const ts = new Date(y, (m ?? 1) - 1, d ?? 1).getTime();
  return Number.isFinite(ts) ? ts : Date.now();
}

/**
 * Fills defaults and migrates older saved data. Used for both app start-up and backup restore,
 * so a restored backup gets exactly the same treatment as data loaded from storage.
 */
function normalizePersisted(saved: Partial<RepForgePersistedState>): {
  state: RepForgePersistedState;
  migrated: boolean;
} {
  let splits = saved.splits && saved.splits.length > 0 ? saved.splits : createStarterSplits();
  let migrated = false;

  if (!splits.some((s) => s.id === STABILITY_BLUEPRINT_SPLIT_ID)) {
    const blueprint = createStabilityBlueprintSplit();
    splits = [blueprint, ...splits.map((s) => ({ ...s, isActive: false }))];
    migrated = true;
  }

  const settings = { ...DEFAULT_SETTINGS, ...(saved.settings ?? {}) };

  const gyms = saved.gyms && saved.gyms.length > 0 ? saved.gyms : [...DEFAULT_GYMS];
  const activeGymId =
    saved.activeGymId && gyms.some((g) => g.id === saved.activeGymId) ? saved.activeGymId : gyms[0].id;

  // Body metrics logged before units were recorded were entered in the unit selected at the time;
  // stamp them with the current unit so later unit switches convert them correctly.
  const rawMetrics = saved.bodyMetrics ?? [];
  const bodyMetrics = rawMetrics.map((b) => (b.unit ? b : { ...b, unit: settings.unit }));
  if (bodyMetrics.some((b, i) => b !== rawMetrics[i])) migrated = true;

  return {
    state: {
      version: 3,
      settings,
      customExercises: saved.customExercises ?? [],
      splits,
      workouts: saved.workouts ?? [],
      activeWorkout: saved.activeWorkout ?? null,
      bodyMetrics,
      exerciseNotes: saved.exerciseNotes ?? {},
      exerciseVideoUrls: saved.exerciseVideoUrls ?? {},
      gyms,
      activeGymId,
    },
    migrated,
  };
}

interface RepForgeStore extends RepForgePersistedState {
  hydrated: boolean;
  activeTab: NavTab;
  showActiveWorkoutScreen: boolean;
  restTimer: RestTimerState;
  supersetNextHint: { nextExerciseName: string; restAfterSec: number } | null;
  lastFinishedWorkout: WorkoutSession | null;

  // Navigation & hydration
  hydrate: () => Promise<void>;
  setActiveTab: (tab: NavTab) => void;
  setShowActiveWorkoutScreen: (open: boolean) => void;
  dismissWorkoutSummary: () => void;
  clearSupersetHint: () => void;
  getAllExercises: () => Exercise[];

  // Gym profiles
  addGym: (name: string, notes?: string) => GymProfile;
  deleteGym: (gymId: string) => void;
  setActiveGym: (gymId: string) => void;
  setActiveWorkoutGym: (gymId: string) => void;

  // Active workout lifecycle
  startEmptyWorkout: (name?: string) => void;
  startRoutineWorkout: (splitId: string, routineId: string) => void;
  updateActiveWorkoutName: (name: string) => void;
  addExerciseToActive: (exerciseId: string) => void;
  swapExerciseInActive: (workoutExerciseId: string, newExerciseId: string) => void;
  removeExerciseFromActive: (workoutExerciseId: string) => void;
  moveExerciseInActive: (workoutExerciseId: string, direction: 'up' | 'down') => void;
  reorderExercisesInActive: (fromIndex: number, toIndex: number) => void;
  toggleSupersetWithNext: (workoutExerciseId: string) => void;
  updateExerciseRestSeconds: (workoutExerciseId: string, seconds: number) => void;
  updateExerciseNote: (workoutExerciseId: string, exerciseId: string, note: string) => void;
  addSetToExercise: (workoutExerciseId: string, type?: SetType) => void;
  addDropSetAfter: (workoutExerciseId: string, setId: string) => void;
  insertWarmupSets: (workoutExerciseId: string, warmups: WarmupSetSuggestion[]) => void;
  updateSet: (workoutExerciseId: string, setId: string, patch: Partial<SetEntry>) => void;
  toggleSetComplete: (workoutExerciseId: string, setId: string) => void;
  deleteSet: (workoutExerciseId: string, setId: string) => void;
  finishActiveWorkout: (options?: { updateTemplate?: boolean; notes?: string }) => WorkoutSession | null;
  discardActiveWorkout: () => void;

  // Rest timer
  startRestTimer: (seconds: number, exerciseName?: string) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  stopRestTimer: () => void;

  // Splits & routines
  setActiveSplit: (splitId: string) => void;
  createSplit: (name: string, description: string, daysPerWeek: number) => WorkoutSplit;
  updateSplitMeta: (splitId: string, patch: Partial<Pick<WorkoutSplit, 'name' | 'description' | 'daysPerWeek' | 'nextRoutineIndex'>>) => void;
  deleteSplit: (splitId: string) => void;
  duplicateSplit: (splitId: string) => void;
  upsertRoutine: (splitId: string, routine: RoutineTemplate) => void;
  deleteRoutine: (splitId: string, routineId: string) => void;

  // Exercise library
  addCustomExercise: (exercise: Omit<Exercise, 'id' | 'isCustom'>) => Exercise;
  duplicateExercise: (exerciseId: string) => Exercise | null;
  deleteCustomExercise: (exerciseId: string) => void;
  setExerciseVideoUrl: (exerciseId: string, url: string) => void;

  // History & body metrics
  deleteWorkout: (workoutId: string) => WorkoutSession | null;
  restoreWorkout: (session: WorkoutSession) => void;
  addBodyMetric: (entry: Omit<BodyMetricEntry, 'id' | 'timestamp'>) => void;
  deleteBodyMetric: (id: string) => void;

  // Settings, demo data, import/export
  updateSettings: (patch: Partial<AppSettings>) => void;
  loadSampleData: () => void;
  clearSampleData: () => void;
  importBackupJSON: (raw: string) => void;
  importFromCSV: (csvText: string) => { importedWorkouts: number; newExercises: number; sourceFormat: string };
  resetAllData: () => Promise<void>;
}

function extractPersisted(state: RepForgeStore): RepForgePersistedState {
  return {
    version: state.version,
    settings: state.settings,
    customExercises: state.customExercises,
    splits: state.splits,
    workouts: state.workouts,
    activeWorkout: state.activeWorkout,
    bodyMetrics: state.bodyMetrics,
    exerciseNotes: state.exerciseNotes,
    exerciseVideoUrls: state.exerciseVideoUrls ?? {},
    gyms: state.gyms ?? [...DEFAULT_GYMS],
    activeGymId: state.activeGymId ?? 'gym_main',
  };
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSnapshot: RepForgePersistedState | null = null;

function flushPersist() {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  if (!pendingSnapshot) return;
  const snapshot = pendingSnapshot;
  pendingSnapshot = null;
  webStorageAdapter.save(snapshot).catch(() => {});
}

function schedulePersist(state: RepForgeStore) {
  if (!state.hydrated) return;
  if (persistTimer) clearTimeout(persistTimer);
  pendingSnapshot = extractPersisted(state);
  persistTimer = setTimeout(flushPersist, 120);
}

// Save right away when the app is backgrounded or closed, so the last tap is never lost.
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushPersist);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushPersist();
  });
}

export const useStore = create<RepForgeStore>((set, get) => ({
  ...getDefaultPersistedState(),
  hydrated: false,
  activeTab: 'today',
  showActiveWorkoutScreen: false,
  restTimer: {
    active: false,
    startedAt: 0,
    endsAt: 0,
    totalSeconds: 90,
  },
  supersetNextHint: null,
  lastFinishedWorkout: null,

  hydrate: async () => {
    const saved = await webStorageAdapter.load();
    if (saved) {
      const { state, migrated } = normalizePersisted(saved);
      set({ ...state, hydrated: true });
      if (migrated) schedulePersist(get());
    } else {
      set({ ...getDefaultPersistedState(), hydrated: true });
      schedulePersist(get());
    }
  },

  setActiveTab: (tab) => set({ activeTab: tab, showActiveWorkoutScreen: false }),
  setShowActiveWorkoutScreen: (open) => set({ showActiveWorkoutScreen: open }),
  dismissWorkoutSummary: () => set({ lastFinishedWorkout: null }),
  clearSupersetHint: () => set({ supersetNextHint: null }),

  getAllExercises: () => {
    const overrides = get().exerciseVideoUrls ?? {};
    return [...BUILT_IN_EXERCISES, ...get().customExercises].map((ex) => {
      if (Object.prototype.hasOwnProperty.call(overrides, ex.id)) {
        const val = overrides[ex.id]?.trim();
        return {
          ...ex,
          videoUrl: val || undefined,
          videoLabel: val ? ex.videoLabel ?? 'Watch Video' : undefined,
        };
      }
      return ex;
    });
  },

  addGym: (name, notes) => {
    const gym: GymProfile = {
      id: uid('gym'),
      name: name.trim() || 'New Gym',
      notes: notes?.trim(),
    };
    const nextGyms = [...(get().gyms ?? DEFAULT_GYMS), gym];
    set({ gyms: nextGyms, activeGymId: gym.id });
    const aw = get().activeWorkout;
    if (aw) {
      set({ activeWorkout: { ...aw, gymId: gym.id, gymName: gym.name } });
    }
    schedulePersist(get());
    return gym;
  },

  deleteGym: (gymId) => {
    const current = get().gyms ?? DEFAULT_GYMS;
    if (current.length <= 1) return;
    const nextGyms = current.filter((g) => g.id !== gymId);
    const nextActive = get().activeGymId === gymId ? nextGyms[0].id : get().activeGymId;
    set({ gyms: nextGyms, activeGymId: nextActive });
    schedulePersist(get());
  },

  setActiveGym: (gymId) => {
    set({ activeGymId: gymId });
    schedulePersist(get());
  },

  setActiveWorkoutGym: (gymId) => {
    const aw = get().activeWorkout;
    const gym = (get().gyms ?? DEFAULT_GYMS).find((g) => g.id === gymId);
    if (!gym) return;
    set({
      activeGymId: gym.id,
      activeWorkout: aw ? { ...aw, gymId: gym.id, gymName: gym.name } : null,
    });
    schedulePersist(get());
  },

  startEmptyWorkout: (name = 'Quick Session') => {
    const { settings, gyms, activeGymId } = get();
    const gym = (gyms ?? DEFAULT_GYMS).find((g) => g.id === activeGymId) ?? DEFAULT_GYMS[0];
    const session: WorkoutSession = {
      id: uid('wk'),
      name,
      splitId: null,
      routineId: null,
      gymId: gym.id,
      gymName: gym.name,
      startedAt: Date.now(),
      finishedAt: null,
      durationSec: 0,
      unit: settings.unit,
      exercises: [],
      totalVolume: 0,
      completedSets: 0,
      prCount: 0,
    };
    set({ activeWorkout: session, showActiveWorkoutScreen: true, supersetNextHint: null });
    schedulePersist(get());
  },

  startRoutineWorkout: (splitId, routineId) => {
    const { splits, workouts, settings, exerciseNotes, gyms, activeGymId } = get();
    const split = splits.find((s) => s.id === splitId);
    const routine = split?.routines.find((r) => r.id === routineId);
    if (!split || !routine) return;

    const gym = (gyms ?? DEFAULT_GYMS).find((g) => g.id === activeGymId) ?? DEFAULT_GYMS[0];

    const exercises: WorkoutExercise[] = routine.exercises.map((tpl) => {
      // Template sets are working sets, so pre-fill them from last time's working sets only
      const ghosts = getWorkingGhosts(getPreviousGhostsForExercise(tpl.exerciseId, workouts, settings.unit, gym.id));
      const sets: SetEntry[] = Array.from({ length: Math.max(1, tpl.defaultSets) }, (_, idx) => {
        const ghost = ghosts[idx] ?? ghosts[ghosts.length - 1];
        return {
          id: uid('set'),
          type: 'normal',
          weight: ghost?.weight ?? null,
          reps: ghost?.reps ?? tpl.targetRepMin,
          rir: tpl.targetRir ?? null,
          completed: false,
        };
      });

      return {
        id: uid('wex'),
        exerciseId: tpl.exerciseId,
        notes: tpl.notes || exerciseNotes[tpl.exerciseId] || '',
        restSeconds: tpl.restSeconds || settings.defaultRestSeconds,
        supersetGroupId: tpl.supersetGroupId ?? null,
        targetRepMin: tpl.targetRepMin,
        targetRepMax: tpl.targetRepMax,
        targetRir: tpl.targetRir ?? 2,
        sets,
      };
    });

    const session: WorkoutSession = {
      id: uid('wk'),
      name: routine.name,
      splitId,
      routineId,
      gymId: gym.id,
      gymName: gym.name,
      startedAt: Date.now(),
      finishedAt: null,
      durationSec: 0,
      unit: settings.unit,
      exercises,
      totalVolume: 0,
      completedSets: 0,
      prCount: 0,
    };

    set({ activeWorkout: session, showActiveWorkoutScreen: true, supersetNextHint: null });
    schedulePersist(get());
  },

  updateActiveWorkoutName: (name) => {
    const aw = get().activeWorkout;
    if (!aw) return;
    set({ activeWorkout: { ...aw, name } });
    schedulePersist(get());
  },

  addExerciseToActive: (exerciseId) => {
    const { activeWorkout, workouts, settings, exerciseNotes } = get();
    if (!activeWorkout) return;
    const ghosts = getWorkingGhosts(
      getPreviousGhostsForExercise(exerciseId, workouts, activeWorkout.unit, activeWorkout.gymId)
    );
    const initialSets = Math.max(3, Math.min(ghosts.length, 4));

    const sets: SetEntry[] = Array.from({ length: initialSets }, (_, idx) => {
      const ghost = ghosts[idx] ?? ghosts[ghosts.length - 1];
      return {
        id: uid('set'),
        type: 'normal',
        weight: ghost?.weight ?? null,
        reps: ghost?.reps ?? 10,
        rir: 2,
        completed: false,
      };
    });

    const nextEx: WorkoutExercise = {
      id: uid('wex'),
      exerciseId,
      notes: exerciseNotes[exerciseId] ?? '',
      restSeconds: settings.defaultRestSeconds,
      targetRepMin: 8,
      targetRepMax: 12,
      targetRir: 2,
      sets,
    };

    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: [...activeWorkout.exercises, nextEx],
      },
    });
    schedulePersist(get());
  },

  swapExerciseInActive: (workoutExerciseId, newExerciseId) => {
    const { activeWorkout, workouts, exerciseNotes } = get();
    if (!activeWorkout) return;
    const ghosts = getPreviousGhostsForExercise(newExerciseId, workouts, activeWorkout.unit, activeWorkout.gymId);
    const workingGhosts = getWorkingGhosts(ghosts);

    const exercises = activeWorkout.exercises.map((ex) => {
      if (ex.id !== workoutExerciseId) return ex;
      const matched = matchGhostsToSets(ex.sets, ghosts);
      const sets = ex.sets.map((s, idx) => {
        if (s.completed) return s;
        const isWorking = s.type !== 'warmup' && s.type !== 'drop';
        const ghost = matched[idx] ?? (isWorking ? workingGhosts[workingGhosts.length - 1] : undefined);
        return {
          ...s,
          weight: ghost?.weight ?? null,
          reps: ghost?.reps ?? s.reps,
        };
      });
      return {
        ...ex,
        exerciseId: newExerciseId,
        notes: exerciseNotes[newExerciseId] ?? '',
        sets,
      };
    });

    set({ activeWorkout: { ...activeWorkout, exercises } });
    schedulePersist(get());
  },

  removeExerciseFromActive: (workoutExerciseId) => {
    const aw = get().activeWorkout;
    if (!aw) return;
    set({
      activeWorkout: {
        ...aw,
        exercises: aw.exercises.filter((e) => e.id !== workoutExerciseId),
      },
    });
    schedulePersist(get());
  },

  moveExerciseInActive: (workoutExerciseId, direction) => {
    const aw = get().activeWorkout;
    if (!aw) return;
    const idx = aw.exercises.findIndex((e) => e.id === workoutExerciseId);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= aw.exercises.length) return;
    get().reorderExercisesInActive(idx, targetIdx);
  },

  reorderExercisesInActive: (fromIndex, toIndex) => {
    const aw = get().activeWorkout;
    if (!aw) return;
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= aw.exercises.length ||
      toIndex >= aw.exercises.length
    ) {
      return;
    }
    const copy = [...aw.exercises];
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);

    // Clear supersetGroupId on any exercise that is no longer adjacent to a partner in the same group
    const cleaned = copy.map((ex, idx) => {
      if (!ex.supersetGroupId) return ex;
      const prevSame = copy[idx - 1]?.supersetGroupId === ex.supersetGroupId;
      const nextSame = copy[idx + 1]?.supersetGroupId === ex.supersetGroupId;
      return prevSame || nextSame ? ex : { ...ex, supersetGroupId: null };
    });

    set({ activeWorkout: { ...aw, exercises: cleaned } });
    schedulePersist(get());
  },

  toggleSupersetWithNext: (workoutExerciseId) => {
    const aw = get().activeWorkout;
    if (!aw) return;
    const idx = aw.exercises.findIndex((e) => e.id === workoutExerciseId);
    if (idx === -1 || idx >= aw.exercises.length - 1) return;

    const current = aw.exercises[idx];
    const next = aw.exercises[idx + 1];
    const copy = [...aw.exercises];

    if (current.supersetGroupId && current.supersetGroupId === next.supersetGroupId) {
      copy[idx] = { ...current, supersetGroupId: null };
      copy[idx + 1] = { ...next, supersetGroupId: null };
    } else {
      const groupId = current.supersetGroupId || next.supersetGroupId || uid('ss');
      copy[idx] = { ...current, supersetGroupId: groupId };
      copy[idx + 1] = { ...next, supersetGroupId: groupId };
    }

    set({ activeWorkout: { ...aw, exercises: copy } });
    schedulePersist(get());
  },

  updateExerciseRestSeconds: (workoutExerciseId, seconds) => {
    const aw = get().activeWorkout;
    if (!aw) return;
    set({
      activeWorkout: {
        ...aw,
        exercises: aw.exercises.map((e) =>
          e.id === workoutExerciseId ? { ...e, restSeconds: Math.max(15, seconds) } : e
        ),
      },
    });
    schedulePersist(get());
  },

  updateExerciseNote: (workoutExerciseId, exerciseId, note) => {
    const { activeWorkout, exerciseNotes } = get();
    if (!activeWorkout) return;
    set({
      exerciseNotes: { ...exerciseNotes, [exerciseId]: note },
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((e) =>
          e.id === workoutExerciseId ? { ...e, notes: note } : e
        ),
      },
    });
    schedulePersist(get());
  },

  addSetToExercise: (workoutExerciseId, type = 'normal') => {
    const aw = get().activeWorkout;
    if (!aw) return;
    const exercises = aw.exercises.map((ex) => {
      if (ex.id !== workoutExerciseId) return ex;
      const prev = ex.sets[ex.sets.length - 1];
      const step = aw.unit === 'lbs' ? 5 : 2.5;
      const dropWeight =
        type === 'drop' && prev?.weight
          ? Math.max(0, Math.round((prev.weight * 0.8) / step) * step)
          : prev?.weight ?? null;

      const newSet: SetEntry = {
        id: uid('set'),
        type,
        weight: type === 'warmup' && prev?.weight ? Math.max(0, Math.round((prev.weight * 0.5) / step) * step) : dropWeight,
        reps: prev?.reps ?? ex.targetRepMin ?? 10,
        rir: type === 'normal' || type === 'myo' ? prev?.rir ?? ex.targetRir ?? 2 : null,
        completed: false,
      };
      return {
        ...ex,
        sets: type === 'warmup' ? [newSet, ...ex.sets] : [...ex.sets, newSet],
      };
    });
    set({ activeWorkout: { ...aw, exercises } });
    schedulePersist(get());
  },

  addDropSetAfter: (workoutExerciseId, setId) => {
    const aw = get().activeWorkout;
    if (!aw) return;
    const step = aw.unit === 'lbs' ? 5 : 2.5;
    const exercises = aw.exercises.map((ex) => {
      if (ex.id !== workoutExerciseId) return ex;
      const idx = ex.sets.findIndex((s) => s.id === setId);
      if (idx === -1) return ex;
      const source = ex.sets[idx];
      const nextWeight =
        source.weight && source.weight > step
          ? Math.max(0, Math.round((source.weight * 0.8) / step) * step)
          : source.weight;
      const dropSet: SetEntry = {
        id: uid('drop'),
        type: 'drop',
        weight: nextWeight ?? null,
        reps: source.reps ?? ex.targetRepMin ?? 10,
        rir: null,
        completed: false,
      };
      const copy = [...ex.sets];
      copy.splice(idx + 1, 0, dropSet);
      return { ...ex, sets: copy };
    });
    set({ activeWorkout: { ...aw, exercises } });
    schedulePersist(get());
  },

  insertWarmupSets: (workoutExerciseId, warmups) => {
    const aw = get().activeWorkout;
    if (!aw || warmups.length === 0) return;
    const exercises = aw.exercises.map((ex) => {
      if (ex.id !== workoutExerciseId) return ex;
      const nonWarmups = ex.sets.filter((s) => s.type !== 'warmup');
      const warmupEntries: SetEntry[] = warmups.map((w) => ({
        id: uid('wset'),
        type: 'warmup',
        weight: w.weight,
        reps: w.reps,
        rir: null,
        completed: false,
      }));
      return { ...ex, sets: [...warmupEntries, ...nonWarmups] };
    });
    set({ activeWorkout: { ...aw, exercises } });
    schedulePersist(get());
  },

  updateSet: (workoutExerciseId, setId, patch) => {
    const aw = get().activeWorkout;
    if (!aw) return;
    const exercises = aw.exercises.map((ex) => {
      if (ex.id !== workoutExerciseId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
      };
    });
    const totals = computeSessionTotals({ ...aw, exercises });
    set({
      activeWorkout: {
        ...aw,
        exercises,
        totalVolume: totals.totalVolume,
        completedSets: totals.completedSets,
      },
    });
    schedulePersist(get());
  },

  toggleSetComplete: (workoutExerciseId, setId) => {
    const { activeWorkout, settings, getAllExercises } = get();
    if (!activeWorkout) return;

    let justCompleted = false;
    let restSec = settings.defaultRestSeconds;
    let exName = '';
    let exIndex = -1;

    const allEx = getAllExercises();
    const exercises = activeWorkout.exercises.map((ex, idx) => {
      if (ex.id !== workoutExerciseId) return ex;
      exIndex = idx;
      restSec = ex.restSeconds || settings.defaultRestSeconds;
      exName = allEx.find((e) => e.id === ex.exerciseId)?.name ?? '';

      return {
        ...ex,
        sets: ex.sets.map((s) => {
          if (s.id !== setId) return s;
          const nextDone = !s.completed;
          justCompleted = nextDone;
          return {
            ...s,
            completed: nextDone,
            completedAt: nextDone ? Date.now() : undefined,
          };
        }),
      };
    });

    const totals = computeSessionTotals({ ...activeWorkout, exercises });
    set({
      activeWorkout: {
        ...activeWorkout,
        exercises,
        totalVolume: totals.totalVolume,
        completedSets: totals.completedSets,
      },
    });

    if (justCompleted) {
      playSetCheckClick(settings.soundEnabled);

      const currentEx = exIndex >= 0 ? exercises[exIndex] : null;
      const nextEx = exIndex >= 0 ? exercises[exIndex + 1] : null;
      const isFirstInSuperset =
        Boolean(currentEx?.supersetGroupId) &&
        nextEx?.supersetGroupId === currentEx?.supersetGroupId;

      const setIdx = currentEx ? currentEx.sets.findIndex((s) => s.id === setId) : -1;
      const toggledSet = currentEx && setIdx >= 0 ? currentEx.sets[setIdx] : null;
      const nextRowIsPendingDrop =
        currentEx && setIdx >= 0 && currentEx.sets[setIdx + 1]?.type === 'drop' && !currentEx.sets[setIdx + 1]?.completed;

      if (toggledSet?.type === 'warmup' || nextRowIsPendingDrop) {
        // Don't interrupt warm-ups or drop-set transitions with a full working rest timer
        set({ supersetNextHint: null });
      } else if (isFirstInSuperset && nextEx) {
        // Superset Exercise A finished -> move directly to Exercise B, then rest after B
        const nextName = allEx.find((e) => e.id === nextEx.exerciseId)?.name ?? 'Next Exercise';
        set({
          supersetNextHint: {
            nextExerciseName: nextName,
            restAfterSec: nextEx.restSeconds || restSec,
          },
        });
      } else {
        set({ supersetNextHint: null });
        if (settings.autoStartRestTimer) get().startRestTimer(restSec, exName);
      }
    }
    schedulePersist(get());
  },

  deleteSet: (workoutExerciseId, setId) => {
    const aw = get().activeWorkout;
    if (!aw) return;
    const exercises = aw.exercises.map((ex) => {
      if (ex.id !== workoutExerciseId) return ex;
      return { ...ex, sets: ex.sets.filter((s) => s.id !== setId) };
    });
    const totals = computeSessionTotals({ ...aw, exercises });
    set({
      activeWorkout: {
        ...aw,
        exercises,
        totalVolume: totals.totalVolume,
        completedSets: totals.completedSets,
      },
    });
    schedulePersist(get());
  },

  finishActiveWorkout: (options) => {
    const { activeWorkout, workouts, splits } = get();
    if (!activeWorkout) return null;

    const now = Date.now();
    const durationSec = Math.max(60, Math.round((now - activeWorkout.startedAt) / 1000));

    // Keep exercises that have at least one completed set
    const cleanedExercises = activeWorkout.exercises
      .map((ex) => ({
        ...ex,
        sets: ex.sets.filter((s) => s.completed),
      }))
      .filter((ex) => ex.sets.length > 0);

    // Nothing was checked off: don't save an empty session or advance the split rotation
    if (cleanedExercises.length === 0) return null;

    const rawFinished: WorkoutSession = {
      ...activeWorkout,
      finishedAt: now,
      durationSec,
      notes: options?.notes ?? activeWorkout.notes,
      exercises: cleanedExercises,
    };

    const annotated = annotateSessionPRs(rawFinished, workouts);

    // Advance nextRoutineIndex on matching split and optionally update routine template
    const nextSplits = splits.map((split) => {
      if (split.id !== activeWorkout.splitId) return split;
      const rIdx = split.routines.findIndex((r) => r.id === activeWorkout.routineId);
      const nextRoutineIndex =
        rIdx >= 0 && split.routines.length > 0 ? (rIdx + 1) % split.routines.length : split.nextRoutineIndex;

      let routines = split.routines;
      if (options?.updateTemplate && rIdx >= 0 && activeWorkout.exercises.length > 0) {
        routines = split.routines.map((r, idx) => {
          if (idx !== rIdx) return r;
          return {
            ...r,
            exercises: activeWorkout.exercises.map((we) => ({
              id: we.id,
              exerciseId: we.exerciseId,
              defaultSets: Math.max(1, we.sets.filter((s) => s.type !== 'warmup').length || we.sets.length),
              targetRepMin: we.targetRepMin ?? 8,
              targetRepMax: we.targetRepMax ?? 12,
              targetRir: we.targetRir ?? 2,
              restSeconds: we.restSeconds,
              supersetGroupId: we.supersetGroupId ?? null,
              notes: we.notes,
            })),
          };
        });
      }

      return { ...split, routines, nextRoutineIndex };
    });

    set({
      workouts: [annotated, ...workouts],
      splits: nextSplits,
      activeWorkout: null,
      showActiveWorkoutScreen: false,
      lastFinishedWorkout: annotated,
      restTimer: { active: false, startedAt: 0, endsAt: 0, totalSeconds: 120 },
    });
    schedulePersist(get());
    return annotated;
  },

  discardActiveWorkout: () => {
    set({
      activeWorkout: null,
      showActiveWorkoutScreen: false,
      restTimer: { active: false, startedAt: 0, endsAt: 0, totalSeconds: 120 },
    });
    schedulePersist(get());
  },

  startRestTimer: (seconds, exerciseName) => {
    const now = Date.now();
    const clamped = Math.max(10, seconds);
    set({
      restTimer: {
        active: true,
        startedAt: now,
        endsAt: now + clamped * 1000,
        totalSeconds: clamped,
        exerciseName,
      },
    });
  },

  adjustRestTimer: (deltaSeconds) => {
    const rt = get().restTimer;
    if (!rt.active) return;
    const now = Date.now();
    const nextEnds = Math.max(now + 1000, rt.endsAt + deltaSeconds * 1000);
    const nextTotal = Math.max(10, Math.round((nextEnds - rt.startedAt) / 1000));
    set({
      restTimer: {
        ...rt,
        endsAt: nextEnds,
        totalSeconds: Math.max(rt.totalSeconds, nextTotal),
      },
    });
  },

  stopRestTimer: () => {
    set({
      restTimer: {
        active: false,
        startedAt: 0,
        endsAt: 0,
        totalSeconds: get().settings.defaultRestSeconds,
      },
    });
  },

  setActiveSplit: (splitId) => {
    set({
      splits: get().splits.map((s) => ({ ...s, isActive: s.id === splitId })),
    });
    schedulePersist(get());
  },

  createSplit: (name, description, daysPerWeek) => {
    const newSplit: WorkoutSplit = {
      id: uid('split'),
      name: name.trim() || 'Custom Split',
      description: description.trim() || 'Custom training split',
      daysPerWeek,
      routines: [],
      createdAt: Date.now(),
      isActive: false,
      nextRoutineIndex: 0,
    };
    set({ splits: [newSplit, ...get().splits] });
    schedulePersist(get());
    return newSplit;
  },

  updateSplitMeta: (splitId, patch) => {
    set({
      splits: get().splits.map((s) => (s.id === splitId ? { ...s, ...patch } : s)),
    });
    schedulePersist(get());
  },

  deleteSplit: (splitId) => {
    const remaining = get().splits.filter((s) => s.id !== splitId);
    if (remaining.length > 0 && !remaining.some((s) => s.isActive)) {
      remaining[0] = { ...remaining[0], isActive: true };
    }
    set({ splits: remaining });
    schedulePersist(get());
  },

  duplicateSplit: (splitId) => {
    const orig = get().splits.find((s) => s.id === splitId);
    if (!orig) return;
    const copy: WorkoutSplit = {
      ...orig,
      id: uid('split'),
      name: `${orig.name} (Copy)`,
      createdAt: Date.now(),
      isActive: false,
      nextRoutineIndex: 0,
      routines: orig.routines.map((r) => ({
        ...r,
        id: uid('rt'),
        exercises: r.exercises.map((e) => ({ ...e, id: uid('re') })),
      })),
    };
    set({ splits: [copy, ...get().splits] });
    schedulePersist(get());
  },

  upsertRoutine: (splitId, routine) => {
    set({
      splits: get().splits.map((s) => {
        if (s.id !== splitId) return s;
        const exists = s.routines.some((r) => r.id === routine.id);
        const routines = exists
          ? s.routines.map((r) => (r.id === routine.id ? routine : r))
          : [...s.routines, routine];
        return { ...s, routines };
      }),
    });
    schedulePersist(get());
  },

  deleteRoutine: (splitId, routineId) => {
    set({
      splits: get().splits.map((s) => {
        if (s.id !== splitId) return s;
        const routines = s.routines.filter((r) => r.id !== routineId);
        return {
          ...s,
          routines,
          nextRoutineIndex: Math.min(s.nextRoutineIndex, Math.max(0, routines.length - 1)),
        };
      }),
    });
    schedulePersist(get());
  },

  addCustomExercise: (input) => {
    const ex: Exercise = {
      ...input,
      id: uid('cex'),
      isCustom: true,
    };
    set({ customExercises: [ex, ...get().customExercises] });
    schedulePersist(get());
    return ex;
  },

  duplicateExercise: (exerciseId) => {
    const orig = get().getAllExercises().find((e) => e.id === exerciseId);
    if (!orig) return null;
    const copy: Exercise = {
      ...orig,
      id: uid('cex'),
      name: `${orig.name} (Custom)`,
      isCustom: true,
    };
    set({ customExercises: [copy, ...get().customExercises] });
    schedulePersist(get());
    return copy;
  },

  deleteCustomExercise: (exerciseId) => {
    set({
      customExercises: get().customExercises.filter((e) => e.id !== exerciseId),
    });
    schedulePersist(get());
  },

  setExerciseVideoUrl: (exerciseId, url) => {
    const cleaned = url.trim();
    const nextMap = { ...(get().exerciseVideoUrls ?? {}), [exerciseId]: cleaned };
    // Also update custom exercise record directly if it is custom
    const customExercises = get().customExercises.map((e) =>
      e.id === exerciseId ? { ...e, videoUrl: cleaned || undefined } : e
    );
    set({ exerciseVideoUrls: nextMap, customExercises });
    schedulePersist(get());
  },

  deleteWorkout: (workoutId) => {
    const found = get().workouts.find((w) => w.id === workoutId) ?? null;
    set({ workouts: get().workouts.filter((w) => w.id !== workoutId) });
    schedulePersist(get());
    return found;
  },

  restoreWorkout: (session) => {
    const exists = get().workouts.some((w) => w.id === session.id);
    if (exists) return;
    set({
      workouts: [session, ...get().workouts].sort((a, b) => b.startedAt - a.startedAt),
    });
    schedulePersist(get());
  },

  addBodyMetric: (entry) => {
    const next: BodyMetricEntry = {
      ...entry,
      id: uid('bm'),
      unit: entry.unit ?? get().settings.unit,
      timestamp: localDateTimestamp(entry.date),
    };
    const filtered = get().bodyMetrics.filter((b) => b.date !== entry.date);
    set({
      bodyMetrics: [next, ...filtered].sort((a, b) => b.timestamp - a.timestamp),
    });
    schedulePersist(get());
  },

  deleteBodyMetric: (id) => {
    set({ bodyMetrics: get().bodyMetrics.filter((b) => b.id !== id) });
    schedulePersist(get());
  },

  updateSettings: (patch) => {
    set({ settings: { ...get().settings, ...patch } });
    schedulePersist(get());
  },

  loadSampleData: () => {
    const demo = createDemoHistory();
    const existingNonDemo = get().workouts.filter((w) => !isDemoWorkoutId(w.id));
    const existingNonDemoBm = get().bodyMetrics.filter((b) => !isDemoBodyMetricId(b.id));
    // Never put a sample entry on a day that already has a real one
    const realDates = new Set(existingNonDemoBm.map((b) => b.date));
    const demoBm = demo.bodyMetrics.filter((b) => !realDates.has(b.date));

    // Annotate demo sessions chronologically for PR flags
    const sortedDemo = [...demo.workouts].sort((a, b) => a.startedAt - b.startedAt);
    const annotated: WorkoutSession[] = [];
    for (const s of sortedDemo) {
      annotated.push(annotateSessionPRs(s, annotated));
    }

    set({
      workouts: [...annotated.reverse(), ...existingNonDemo],
      bodyMetrics: [...demoBm, ...existingNonDemoBm].sort((a, b) => b.timestamp - a.timestamp),
    });
    schedulePersist(get());
  },

  clearSampleData: () => {
    set({
      workouts: get().workouts.filter((w) => !isDemoWorkoutId(w.id)),
      bodyMetrics: get().bodyMetrics.filter((b) => !isDemoBodyMetricId(b.id)),
    });
    schedulePersist(get());
  },

  importBackupJSON: (raw) => {
    const { state } = normalizePersisted(parseFullBackupJSON(raw));
    set({
      ...state,
      showActiveWorkoutScreen: false,
      supersetNextHint: null,
      lastFinishedWorkout: null,
      restTimer: { active: false, startedAt: 0, endsAt: 0, totalSeconds: state.settings.defaultRestSeconds },
    });
    schedulePersist(get());
  },

  importFromCSV: (csvText) => {
    const { getAllExercises, settings, workouts, customExercises } = get();
    const result = importWorkoutsFromCSV(csvText, getAllExercises(), settings.unit);
    set({
      customExercises: [...result.newCustomExercises, ...customExercises],
      workouts: [...result.workouts, ...workouts].sort((a, b) => b.startedAt - a.startedAt),
    });
    schedulePersist(get());
    return {
      importedWorkouts: result.workouts.length,
      newExercises: result.newCustomExercises.length,
      sourceFormat: result.sourceFormat,
    };
  },

  resetAllData: async () => {
    await webStorageAdapter.clear();
    set({
      ...getDefaultPersistedState(),
      hydrated: true,
      showActiveWorkoutScreen: false,
      supersetNextHint: null,
      lastFinishedWorkout: null,
      restTimer: { active: false, startedAt: 0, endsAt: 0, totalSeconds: DEFAULT_SETTINGS.defaultRestSeconds },
    });
    schedulePersist(get());
  },
}));
