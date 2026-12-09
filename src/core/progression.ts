import { SET_TYPE_META } from './types';
import type { Exercise, SetEntry, WeightUnit, WorkoutSession } from './types';

export interface OverloadRecommendation {
  status: 'increase_weight' | 'add_reps' | 'hold_recover' | 'baseline';
  headline: string;
  detail: string;
  suggestedWeight: number | null;
  suggestedReps: number | null;
  lastSummary: string | null;
}

export interface PreviousSetGhost {
  weight: number | null;
  reps: number | null;
  rir?: number | null;
  durationSec?: number | null;
}

/**
 * Finds the most recent completed session containing this exercise
 * and returns its working sets for ghost-row prefill.
 */
export function getLastExercisePerformance(
  exerciseId: string,
  workouts: WorkoutSession[]
): { date: number; sets: SetEntry[] } | null {
  const sorted = [...workouts]
    .filter((w) => w.finishedAt)
    .sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt));

  for (const session of sorted) {
    const match = session.exercises.find((ex) => ex.exerciseId === exerciseId);
    if (match) {
      const completed = match.sets.filter((s) => s.completed);
      if (completed.length > 0) {
        return { date: session.finishedAt ?? session.startedAt, sets: completed };
      }
    }
  }
  return null;
}

export function getPreviousGhostsForExercise(
  exerciseId: string,
  workouts: WorkoutSession[]
): PreviousSetGhost[] {
  const last = getLastExercisePerformance(exerciseId, workouts);
  if (!last) return [];
  return last.sets.map((s) => ({
    weight: s.weight,
    reps: s.reps,
    rir: s.rir,
    durationSec: s.durationSec,
  }));
}

/**
 * Smart Progressive Overload Engine (Double Progression + RIR Autoregulation).
 * - If all working sets hit >= targetRepMax (or avg RIR >= 3 at rep target), bump weight by exercise increment and reset to targetRepMin.
 * - If sets are within [targetRepMin, targetRepMax), keep weight and suggest +1 rep.
 * - If reps fell below targetRepMin or avg RIR == 0 with missed reps, suggest holding or micro-deloading.
 */
export function computeOverloadRecommendation(
  exercise: Exercise | undefined,
  workouts: WorkoutSession[],
  unit: WeightUnit,
  targetRepMin = 8,
  targetRepMax = 12,
  targetRir = 2
): OverloadRecommendation {
  if (!exercise) {
    return {
      status: 'baseline',
      headline: 'Log your baseline',
      detail: 'Complete a session to unlock automatic progression targets.',
      suggestedWeight: null,
      suggestedReps: targetRepMin,
      lastSummary: null,
    };
  }

  const last = getLastExercisePerformance(exercise.id, workouts);
  if (!last) {
    return {
      status: 'baseline',
      headline: 'Establish baseline',
      detail: `Aim for ${targetRepMin}–${targetRepMax} clean reps with ~${targetRir} RIR.`,
      suggestedWeight: null,
      suggestedReps: targetRepMin,
      lastSummary: null,
    };
  }

  const workingSets = last.sets.filter(
    (s) => SET_TYPE_META[s.type].countsAsWorking && (s.reps ?? 0) > 0
  );

  if (workingSets.length === 0) {
    return {
      status: 'baseline',
      headline: 'Establish baseline',
      detail: `Target ${targetRepMin}–${targetRepMax} working reps.`,
      suggestedWeight: null,
      suggestedReps: targetRepMin,
      lastSummary: null,
    };
  }

  const topWeight = Math.max(...workingSets.map((s) => s.weight ?? 0));
  const repsList = workingSets.map((s) => s.reps ?? 0);
  const minReps = Math.min(...repsList);
  const maxReps = Math.max(...repsList);
  const avgReps = Math.round((repsList.reduce((a, b) => a + b, 0) / repsList.length) * 10) / 10;

  const rirSets = workingSets.filter((s) => s.rir !== null && s.rir !== undefined);
  const avgRir =
    rirSets.length > 0
      ? rirSets.reduce((sum, s) => sum + (s.rir ?? 0), 0) / rirSets.length
      : null;

  const inc =
    unit === 'lbs'
      ? exercise.defaultIncrementLbs ?? 5
      : exercise.defaultIncrementKg ?? 2.5;

  const lastSummary =
    exercise.trackingType === 'bodyweight_reps' && topWeight === 0
      ? `Last: ${workingSets.length}×${avgReps} BW`
      : `Last: ${topWeight} ${unit} × ${repsList.join(', ')}`;

  // Bodyweight without load
  if (exercise.trackingType === 'bodyweight_reps' && topWeight === 0) {
    if (minReps >= targetRepMax) {
      return {
        status: 'increase_weight',
        headline: `Add +${inc} ${unit} load`,
        detail: `You cleared ${targetRepMax} reps across all sets. Add weight or aim for ${maxReps + 1} reps.`,
        suggestedWeight: inc,
        suggestedReps: targetRepMin,
        lastSummary,
      };
    }
    return {
      status: 'add_reps',
      headline: `Chase ${maxReps + 1} reps`,
      detail: `Build toward ${targetRepMax} reps per set before adding external weight.`,
      suggestedWeight: 0,
      suggestedReps: Math.min(targetRepMax, Math.ceil(avgReps) + 1),
      lastSummary,
    };
  }

  // Case 1: Cleared top of rep range across all working sets, OR hit strong reps with plenty in reserve
  const allClearedTop = minReps >= targetRepMax;
  const veryEasyRir = avgRir !== null && avgRir >= targetRir + 1.5 && minReps >= targetRepMin;

  if (allClearedTop || veryEasyRir) {
    const nextWeight =
      exercise.trackingType === 'assisted_bodyweight'
        ? Math.max(0, topWeight - inc)
        : topWeight + inc;
    const actionVerb =
      exercise.trackingType === 'assisted_bodyweight' ? `Drop assist to ${nextWeight}` : `Bump to ${nextWeight}`;
    return {
      status: 'increase_weight',
      headline: `${actionVerb} ${unit} × ${targetRepMin}`,
      detail: allClearedTop
        ? `All working sets hit ${targetRepMax}+ reps last session — ready to overload (+${inc} ${unit}).`
        : `Avg ${avgRir?.toFixed(1)} RIR showed extra strength in reserve — increase load.`,
      suggestedWeight: nextWeight,
      suggestedReps: targetRepMin,
      lastSummary,
    };
  }

  // Case 2: Missed floor of rep range -> hold load and stabilize
  if (minReps < targetRepMin && (avgRir === null || avgRir <= 1)) {
    return {
      status: 'hold_recover',
      headline: `Hold ${topWeight} ${unit} × ${targetRepMin}`,
      detail: `Reps dipped under ${targetRepMin} at high effort. Match weight and lock in clean form.`,
      suggestedWeight: topWeight,
      suggestedReps: targetRepMin,
      lastSummary,
    };
  }

  // Case 3: Standard double progression -> keep weight, add +1 rep
  const nextRepGoal = Math.min(targetRepMax, Math.floor(avgReps) + 1);
  return {
    status: 'add_reps',
    headline: `${topWeight} ${unit} × ${nextRepGoal} reps`,
    detail: `Keep ${topWeight} ${unit} and beat last session by +1 rep per set (range ${targetRepMin}–${targetRepMax}).`,
    suggestedWeight: topWeight,
    suggestedReps: nextRepGoal,
    lastSummary,
  };
}
