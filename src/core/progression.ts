import { convertWeight } from './calculators';
import { SET_TYPE_META } from './types';
import type { Exercise, SetEntry, SetType, WeightUnit, WorkoutSession } from './types';

export interface OverloadRecommendation {
  status: 'increase_weight' | 'add_reps' | 'hold_recover' | 'baseline';
  headline: string;
  detail: string;
  suggestedWeight: number | null;
  suggestedReps: number | null;
  lastSummary: string | null;
  fromOtherGym?: string | null;
}

export interface PreviousSetGhost {
  type: SetType;
  weight: number | null;
  reps: number | null;
  rir?: number | null;
  durationSec?: number | null;
}

/**
 * Finds the most recent completed session containing this exercise.
 * If gymId is provided, prefers history from that exact gym first,
 * falling back to any gym (and flagging fromOtherGym) if no sessions exist at this gym yet.
 * Set weights are converted into `unit`, since past sessions may have been logged in the other unit.
 */
export function getLastExercisePerformance(
  exerciseId: string,
  workouts: WorkoutSession[],
  unit: WeightUnit,
  gymId?: string | null
): { date: number; sets: SetEntry[]; fromOtherGym?: string | null } | null {
  const inUnit = (session: WorkoutSession, sets: SetEntry[]): SetEntry[] =>
    session.unit === unit
      ? sets
      : sets.map((s) => ({ ...s, weight: s.weight === null ? null : convertWeight(s.weight, session.unit, unit) }));

  const sorted = [...workouts]
    .filter((w) => w.finishedAt)
    .sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt));

  if (gymId) {
    for (const session of sorted) {
      if (session.gymId !== gymId) continue;
      const match = session.exercises.find((ex) => ex.exerciseId === exerciseId);
      if (match) {
        const completed = match.sets.filter((s) => s.completed);
        if (completed.length > 0) {
          return { date: session.finishedAt ?? session.startedAt, sets: inUnit(session, completed), fromOtherGym: null };
        }
      }
    }
  }

  for (const session of sorted) {
    const match = session.exercises.find((ex) => ex.exerciseId === exerciseId);
    if (match) {
      const completed = match.sets.filter((s) => s.completed);
      if (completed.length > 0) {
        const otherGym = gymId && session.gymId && session.gymId !== gymId ? session.gymName ?? 'other gym' : null;
        return { date: session.finishedAt ?? session.startedAt, sets: inUnit(session, completed), fromOtherGym: otherGym };
      }
    }
  }
  return null;
}

export function getPreviousGhostsForExercise(
  exerciseId: string,
  workouts: WorkoutSession[],
  unit: WeightUnit,
  gymId?: string | null
): PreviousSetGhost[] {
  const last = getLastExercisePerformance(exerciseId, workouts, unit, gymId);
  if (!last) return [];
  return last.sets.map((s) => ({
    type: s.type,
    weight: s.weight,
    reps: s.reps,
    rir: s.rir,
    durationSec: s.durationSec,
  }));
}

type GhostKind = 'warmup' | 'drop' | 'working';

function ghostKind(type: SetType): GhostKind {
  if (type === 'warmup') return 'warmup';
  if (type === 'drop') return 'drop';
  return 'working';
}

/** Previous working sets only (no warm-ups or drop sets): the right source for pre-filling working sets. */
export function getWorkingGhosts(ghosts: PreviousSetGhost[]): PreviousSetGhost[] {
  return ghosts.filter((g) => ghostKind(g.type) === 'working');
}

/**
 * Pairs each current set with last session's set of the same kind at the same position,
 * so warm-up 1 lines up with warm-up 1 and working set 1 with working set 1.
 */
export function matchGhostsToSets(
  sets: { type: SetType }[],
  ghosts: PreviousSetGhost[]
): (PreviousSetGhost | undefined)[] {
  const byKind: Record<GhostKind, PreviousSetGhost[]> = { warmup: [], drop: [], working: [] };
  for (const g of ghosts) byKind[ghostKind(g.type)].push(g);
  const seen: Record<GhostKind, number> = { warmup: 0, drop: 0, working: 0 };
  return sets.map((s) => {
    const kind = ghostKind(s.type);
    return byKind[kind][seen[kind]++];
  });
}

function formatRange(min: number, max: number, unitSuffix = ''): string {
  return min === max ? `${min}${unitSuffix}` : `${min}–${max}${unitSuffix}`;
}

/**
 * Smart Progressive Overload Engine (Double Progression + RIR Autoregulation).
 * Gym-aware and handles duration/bodyweight exercises cleanly.
 */
export function computeOverloadRecommendation(
  exercise: Exercise | undefined,
  workouts: WorkoutSession[],
  unit: WeightUnit,
  targetRepMin = 8,
  targetRepMax = 12,
  targetRir = 2,
  gymId?: string | null
): OverloadRecommendation {
  const repRangeLabel = formatRange(targetRepMin, targetRepMax);

  if (!exercise) {
    return {
      status: 'baseline',
      headline: 'Log your baseline',
      detail: 'Complete a session to unlock automatic progression targets.',
      suggestedWeight: null,
      suggestedReps: null,
      lastSummary: null,
    };
  }

  if (exercise.trackingType === 'duration') {
    const last = getLastExercisePerformance(exercise.id, workouts, unit, gymId);
    if (!last) {
      return {
        status: 'baseline',
        headline: `Target ${formatRange(targetRepMin, targetRepMax, 's')} holds`,
        detail: 'Focus on crisp isometric bracing and steady breathing.',
        suggestedWeight: null,
        suggestedReps: null,
        lastSummary: null,
      };
    }
    const maxSec = Math.max(...last.sets.map((s) => s.reps ?? s.durationSec ?? 0));
    const nextSec = Math.min(targetRepMax, maxSec + 2);
    return {
      status: 'add_reps',
      headline: `Target ${nextSec}s holds`,
      detail: `Last session hit ${maxSec}s. Build control smoothly up to ${targetRepMax}s.`,
      suggestedWeight: null,
      suggestedReps: nextSec,
      lastSummary: `Last: ${maxSec}s`,
      fromOtherGym: last.fromOtherGym,
    };
  }

  const last = getLastExercisePerformance(exercise.id, workouts, unit, gymId);
  if (!last) {
    return {
      status: 'baseline',
      headline: 'Establish baseline',
      detail: `Aim for ${repRangeLabel} clean reps with ~${targetRir} RIR.`,
      suggestedWeight: null,
      suggestedReps: null,
      lastSummary: null,
    };
  }

  const workingSets = last.sets.filter(
    (s) => SET_TYPE_META[s.type].countsAsWorking && s.type !== 'drop' && (s.reps ?? 0) > 0
  );

  if (workingSets.length === 0) {
    return {
      status: 'baseline',
      headline: 'Establish baseline',
      detail: `Target ${repRangeLabel} working reps.`,
      suggestedWeight: null,
      suggestedReps: null,
      lastSummary: null,
      fromOtherGym: last.fromOtherGym,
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

  const gymPrefix = last.fromOtherGym ? `(${last.fromOtherGym}) ` : '';

  const lastSummary =
    exercise.trackingType === 'bodyweight_reps' && topWeight === 0
      ? `${gymPrefix}Last: ${workingSets.length}×${avgReps} BW`
      : `${gymPrefix}Last: ${topWeight} ${unit} × ${repsList.join(', ')}`;

  if (exercise.trackingType === 'bodyweight_reps' && topWeight === 0) {
    if (minReps >= targetRepMax && inc > 0) {
      return {
        status: 'increase_weight',
        headline: `Add +${inc} ${unit} load`,
        detail: `${gymPrefix}You cleared ${targetRepMax} reps across all sets. Add weight or aim for ${maxReps + 1} reps.`,
        suggestedWeight: inc,
        suggestedReps: targetRepMin,
        lastSummary,
        fromOtherGym: last.fromOtherGym,
      };
    }
    return {
      status: 'add_reps',
      headline: `Chase ${maxReps + 1} BW reps`,
      detail: `${gymPrefix}Build toward ${targetRepMax} clean bodyweight reps per set.`,
      suggestedWeight: 0,
      suggestedReps: Math.min(targetRepMax, Math.ceil(avgReps) + 1),
      lastSummary,
      fromOtherGym: last.fromOtherGym,
    };
  }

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
      detail: last.fromOtherGym
        ? `Based on ${last.fromOtherGym} — adjust if this gym's machine feels different.`
        : allClearedTop
          ? `All working sets hit ${targetRepMax}+ reps last session — ready to overload (+${inc} ${unit}).`
          : `Avg ${avgRir?.toFixed(1)} RIR showed extra strength in reserve — increase load.`,
      suggestedWeight: nextWeight,
      suggestedReps: targetRepMin,
      lastSummary,
      fromOtherGym: last.fromOtherGym,
    };
  }

  if (minReps < targetRepMin && (avgRir === null || avgRir <= 1)) {
    return {
      status: 'hold_recover',
      headline: `Hold ${topWeight} ${unit} × ${targetRepMin}`,
      detail: `${gymPrefix}Reps dipped under ${targetRepMin} at high effort. Match weight and lock in clean form.`,
      suggestedWeight: topWeight,
      suggestedReps: targetRepMin,
      lastSummary,
      fromOtherGym: last.fromOtherGym,
    };
  }

  const nextRepGoal = Math.min(targetRepMax, Math.floor(avgReps) + 1);
  return {
    status: 'add_reps',
    headline: `${topWeight} ${unit} × ${nextRepGoal} reps`,
    detail: last.fromOtherGym
      ? `Based on ${last.fromOtherGym} — adjust load if this gym's stack/pulley differs.`
      : `Keep ${topWeight} ${unit} and beat last session by +1 rep per set (target ${repRangeLabel}).`,
    suggestedWeight: topWeight,
    suggestedReps: nextRepGoal,
    lastSummary,
    fromOtherGym: last.fromOtherGym,
  };
}
