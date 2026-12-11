import { convertWeightPrecise, estimate1RM } from './calculators';
import { SET_TYPE_META } from './types';
import type { Exercise, MuscleGroup, WeightUnit, WorkoutSession } from './types';

export interface ExercisePrSummary {
  exerciseId: string;
  exerciseName: string;
  maxWeight: number;
  maxWeightReps: number;
  maxWeightDate: number;
  best1RM: number;
  best1RMWeight: number;
  best1RMReps: number;
  best1RMDate: number;
  bestSetVolume: number;
  totalSessions: number;
}

export interface ExerciseHistoryPoint {
  date: number;
  label: string;
  maxWeight: number;
  est1RM: number;
  totalVolume: number;
  workingSets: number;
}

export interface MuscleWeeklyStat {
  muscle: MuscleGroup;
  weeklySets: number; // primary = 1, secondary = 0.5
  targetMin: number;
  targetMax: number;
  hoursSinceTrained: number | null;
  recoveryPct: number; // 0 (just hammered) to 100 (fully fresh)
}

const MUSCLE_WEEKLY_TARGETS: Record<MuscleGroup, [number, number]> = {
  chest: [10, 18],
  upper_back: [10, 18],
  lats: [10, 18],
  front_delts: [6, 12],
  side_delts: [10, 18],
  rear_delts: [8, 16],
  biceps: [8, 16],
  triceps: [8, 16],
  forearms: [4, 10],
  quads: [10, 18],
  hamstrings: [8, 16],
  glutes: [8, 16],
  calves: [8, 14],
  abs: [6, 14],
  lower_back: [4, 10],
};

/** A session's total volume expressed in `unit` (sessions keep the unit they were logged in). */
export function getSessionVolumeIn(session: WorkoutSession, unit: WeightUnit): number {
  return Math.round(convertWeightPrecise(session.totalVolume, session.unit, unit));
}

export function getExerciseMap(exercises: Exercise[]): Map<string, Exercise> {
  return new Map(exercises.map((e) => [e.id, e]));
}

export function computeSessionTotals(session: WorkoutSession): {
  totalVolume: number;
  completedSets: number;
} {
  let totalVolume = 0;
  let completedSets = 0;

  for (const ex of session.exercises) {
    for (const set of ex.sets) {
      if (!set.completed) continue;
      completedSets += 1;
      if (SET_TYPE_META[set.type].countsAsWorking) {
        const w = set.weight ?? 0;
        const r = set.reps ?? 0;
        if (w > 0 && r > 0) {
          totalVolume += w * r;
        }
      }
    }
  }

  return { totalVolume: Math.round(totalVolume), completedSets };
}

/**
 * Evaluates a finished session against all prior workouts and tags any set that breaks
 * Weight PR, Est. 1RM PR, or Set Volume PR. Returns the annotated session & total PR count.
 */
export function annotateSessionPRs(
  session: WorkoutSession,
  priorWorkouts: WorkoutSession[]
): WorkoutSession {
  const bestByExercise = new Map<
    string,
    { maxWeight: number; best1RM: number; bestSetVol: number }
  >();

  for (const w of priorWorkouts) {
    if (w.id === session.id || !w.finishedAt) continue;
    for (const ex of w.exercises) {
      const current = bestByExercise.get(ex.exerciseId) ?? {
        maxWeight: 0,
        best1RM: 0,
        bestSetVol: 0,
      };
      for (const s of ex.sets) {
        if (!s.completed || !SET_TYPE_META[s.type].countsAsWorking) continue;
        const weight = convertWeightPrecise(s.weight ?? 0, w.unit, session.unit);
        const reps = s.reps ?? 0;
        if (weight > current.maxWeight) current.maxWeight = weight;
        const e1rm = estimate1RM(weight, reps);
        if (e1rm > current.best1RM) current.best1RM = e1rm;
        const vol = weight * reps;
        if (vol > current.bestSetVol) current.bestSetVol = vol;
      }
      bestByExercise.set(ex.exerciseId, current);
    }
  }

  let prCount = 0;
  const exercises = session.exercises.map((ex) => {
    const prev = bestByExercise.get(ex.exerciseId);
    const hasHistory = !!prev && (prev.maxWeight > 0 || prev.best1RM > 0);
    let runningWeight = prev?.maxWeight ?? 0;
    let running1RM = prev?.best1RM ?? 0;
    let runningVol = prev?.bestSetVol ?? 0;

    const sets = ex.sets.map((s) => {
      if (!s.completed || !SET_TYPE_META[s.type].countsAsWorking) {
        return { ...s, isPrWeight: false, isPr1RM: false, isPrVolume: false };
      }
      const weight = s.weight ?? 0;
      const reps = s.reps ?? 0;
      const e1rm = estimate1RM(weight, reps);
      const vol = weight * reps;

      const isPrWeight = hasHistory && weight > runningWeight && weight > 0;
      const isPr1RM = hasHistory && e1rm > running1RM && e1rm > 0;
      const isPrVolume = hasHistory && vol > runningVol && vol > 0;

      if (weight > runningWeight) runningWeight = weight;
      if (e1rm > running1RM) running1RM = e1rm;
      if (vol > runningVol) runningVol = vol;

      if (isPrWeight || isPr1RM) {
        prCount += 1;
      }
      return { ...s, isPrWeight, isPr1RM, isPrVolume };
    });

    return { ...ex, sets };
  });

  const totals = computeSessionTotals({ ...session, exercises });
  return {
    ...session,
    exercises,
    totalVolume: totals.totalVolume,
    completedSets: totals.completedSets,
    prCount,
  };
}

/**
 * Returns chronological series for charts (All-time, no artificial 3-month paywall).
 */
export function getExerciseHistorySeries(
  exerciseId: string,
  workouts: WorkoutSession[],
  unit: WeightUnit
): ExerciseHistoryPoint[] {
  const sorted = [...workouts]
    .filter((w) => w.finishedAt)
    .sort((a, b) => (a.finishedAt ?? a.startedAt) - (b.finishedAt ?? b.startedAt));

  const points: ExerciseHistoryPoint[] = [];

  for (const w of sorted) {
    const match = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (!match) continue;
    const working = match.sets.filter(
      (s) => s.completed && SET_TYPE_META[s.type].countsAsWorking
    );
    if (working.length === 0) continue;

    let maxWeight = 0;
    let est1RM = 0;
    let totalVolume = 0;

    for (const s of working) {
      const wt = convertWeightPrecise(s.weight ?? 0, w.unit, unit);
      const rp = s.reps ?? 0;
      if (wt > maxWeight) maxWeight = wt;
      const e1 = estimate1RM(wt, rp);
      if (e1 > est1RM) est1RM = e1;
      totalVolume += wt * rp;
    }

    const ts = w.finishedAt ?? w.startedAt;
    const d = new Date(ts);
    const label = `${d.getMonth() + 1}/${d.getDate()}`;
    points.push({
      date: ts,
      label,
      maxWeight,
      est1RM,
      totalVolume: Math.round(totalVolume),
      workingSets: working.length,
    });
  }

  return points;
}

export function getAllExercisePRs(
  workouts: WorkoutSession[],
  exercises: Exercise[],
  unit: WeightUnit
): ExercisePrSummary[] {
  const exMap = getExerciseMap(exercises);
  const map = new Map<string, ExercisePrSummary>();

  for (const w of workouts) {
    if (!w.finishedAt) continue;
    const ts = w.finishedAt;
    for (const ex of w.exercises) {
      const working = ex.sets.filter(
        (s) => s.completed && SET_TYPE_META[s.type].countsAsWorking && (s.weight ?? 0) > 0 && (s.reps ?? 0) > 0
      );
      if (working.length === 0) continue;

      const meta = exMap.get(ex.exerciseId);
      const entry = map.get(ex.exerciseId) ?? {
        exerciseId: ex.exerciseId,
        exerciseName: meta?.name ?? ex.exerciseId,
        maxWeight: 0,
        maxWeightReps: 0,
        maxWeightDate: ts,
        best1RM: 0,
        best1RMWeight: 0,
        best1RMReps: 0,
        best1RMDate: ts,
        bestSetVolume: 0,
        totalSessions: 0,
      };
      entry.totalSessions += 1;

      for (const s of working) {
        const wt = convertWeightPrecise(s.weight ?? 0, w.unit, unit);
        const rp = s.reps ?? 0;
        const e1 = estimate1RM(wt, rp);
        const vol = wt * rp;

        if (wt > entry.maxWeight || (wt === entry.maxWeight && rp > entry.maxWeightReps)) {
          entry.maxWeight = wt;
          entry.maxWeightReps = rp;
          entry.maxWeightDate = ts;
        }
        if (e1 > entry.best1RM) {
          entry.best1RM = e1;
          entry.best1RMWeight = wt;
          entry.best1RMReps = rp;
          entry.best1RMDate = ts;
        }
        if (vol > entry.bestSetVolume) {
          entry.bestSetVolume = vol;
        }
      }
      map.set(ex.exerciseId, entry);
    }
  }

  return Array.from(map.values()).sort((a, b) => b.best1RM - a.best1RM);
}

/**
 * Computes weekly effective working sets (last 7 days) and recovery freshness per muscle.
 * Primary muscle gets 1.0 set credit; secondary muscles get 0.5 set credit.
 */
export function computeMuscleWeeklyStats(
  workouts: WorkoutSession[],
  exercises: Exercise[],
  now = Date.now()
): MuscleWeeklyStat[] {
  const exMap = getExerciseMap(exercises);
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

  const setsByMuscle: Record<MuscleGroup, number> = {
    chest: 0,
    upper_back: 0,
    lats: 0,
    front_delts: 0,
    side_delts: 0,
    rear_delts: 0,
    biceps: 0,
    triceps: 0,
    forearms: 0,
    quads: 0,
    hamstrings: 0,
    glutes: 0,
    calves: 0,
    abs: 0,
    lower_back: 0,
  };

  const lastTrainedAt: Partial<Record<MuscleGroup, number>> = {};

  for (const w of workouts) {
    if (!w.finishedAt) continue;
    const ts = w.finishedAt;
    for (const we of w.exercises) {
      const ex = exMap.get(we.exerciseId);
      if (!ex) continue;
      const workingCount = we.sets.filter(
        (s) => s.completed && SET_TYPE_META[s.type].countsAsWorking
      ).length;
      if (workingCount === 0) continue;

      const updateLast = (m: MuscleGroup) => {
        if (!lastTrainedAt[m] || ts > lastTrainedAt[m]!) {
          lastTrainedAt[m] = ts;
        }
      };

      updateLast(ex.primaryMuscle);
      for (const sec of ex.secondaryMuscles) {
        updateLast(sec);
      }

      if (ts >= sevenDaysAgo) {
        setsByMuscle[ex.primaryMuscle] += workingCount;
        for (const sec of ex.secondaryMuscles) {
          setsByMuscle[sec] += workingCount * 0.5;
        }
      }
    }
  }

  return (Object.keys(MUSCLE_WEEKLY_TARGETS) as MuscleGroup[]).map((muscle) => {
    const [targetMin, targetMax] = MUSCLE_WEEKLY_TARGETS[muscle];
    const weeklySets = Math.round(setsByMuscle[muscle] * 10) / 10;
    const lastTs = lastTrainedAt[muscle];
    const hoursSinceTrained = lastTs ? Math.max(0, (now - lastTs) / (1000 * 60 * 60)) : null;

    // Roughly 72h for full recovery on larger muscles, 48h on smaller
    const recoveryWindowHours = ['quads', 'hamstrings', 'glutes', 'chest', 'lats', 'upper_back', 'lower_back'].includes(
      muscle
    )
      ? 72
      : 48;

    const recoveryPct =
      hoursSinceTrained === null
        ? 100
        : Math.min(100, Math.round((hoursSinceTrained / recoveryWindowHours) * 100));

    return {
      muscle,
      weeklySets,
      targetMin,
      targetMax,
      hoursSinceTrained,
      recoveryPct,
    };
  });
}

export function getWeeklyWorkoutCount(workouts: WorkoutSession[], now = Date.now()): number {
  const startOfWeek = new Date(now);
  const day = startOfWeek.getDay(); // 0=Sun
  const diffToMonday = day === 0 ? 6 : day - 1;
  startOfWeek.setHours(0, 0, 0, 0);
  startOfWeek.setDate(startOfWeek.getDate() - diffToMonday);
  const threshold = startOfWeek.getTime();

  return workouts.filter((w) => (w.finishedAt ?? 0) >= threshold).length;
}

export function getWeeklyStreak(workouts: WorkoutSession[], weeklyGoal: number, now = Date.now()): number {
  if (workouts.length === 0) return 0;
  const finished = workouts.filter((w) => w.finishedAt);
  if (finished.length === 0) return 0;

  const getWeekKey = (ts: number) => {
    const d = new Date(ts);
    const day = d.getDay();
    const diff = day === 0 ? 6 : day - 1;
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - diff);
    return d.getTime();
  };

  const counts = new Map<number, number>();
  for (const w of finished) {
    const key = getWeekKey(w.finishedAt!);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  // Step back a week via the calendar, not a fixed 7*24h, so DST weeks (167h / 169h) still line up.
  const previousWeek = (weekKey: number) => getWeekKey(weekKey - 3 * 24 * 60 * 60 * 1000);

  const currentWeek = getWeekKey(now);
  let streak = 0;

  // Count current week if goal already met; otherwise start checking from last week
  let cursor = (counts.get(currentWeek) ?? 0) >= Math.max(1, weeklyGoal) ? currentWeek : previousWeek(currentWeek);

  while ((counts.get(cursor) ?? 0) >= Math.max(1, Math.min(weeklyGoal, 2))) {
    streak += 1;
    cursor = previousWeek(cursor);
  }
  return streak;
}

export function formatDateKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
