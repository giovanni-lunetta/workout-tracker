export type WeightUnit = 'lbs' | 'kg';

export type MuscleGroup =
  | 'chest'
  | 'upper_back'
  | 'lats'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'abs'
  | 'lower_back';

export type EquipmentType =
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'bodyweight'
  | 'smith'
  | 'kettlebell'
  | 'ez_bar'
  | 'band';

export type ExerciseTrackingType =
  | 'weight_reps'
  | 'bodyweight_reps'
  | 'assisted_bodyweight'
  | 'duration'
  | 'weight_duration';

export type SetType = 'normal' | 'warmup' | 'drop' | 'failure' | 'myo';

export interface Exercise {
  id: string;
  name: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: EquipmentType;
  trackingType: ExerciseTrackingType;
  cues: string;
  videoUrl?: string;
  videoLabel?: string;
  approvedSwaps?: string[];
  isCustom?: boolean;
  defaultIncrementLbs?: number;
  defaultIncrementKg?: number;
}

export interface GymProfile {
  id: string;
  name: string;
  notes?: string;
}

export interface SetEntry {
  id: string;
  type: SetType;
  weight: number | null; // stored in user's preferred unit at time of logging, normalized in app unit
  reps: number | null;
  durationSec?: number | null;
  rir?: number | null; // 0 to 5 (Reps in Reserve)
  rpe?: number | null; // 5 to 10
  completed: boolean;
  completedAt?: number;
  isPrWeight?: boolean;
  isPr1RM?: boolean;
  isPrVolume?: boolean;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  notes?: string;
  restSeconds: number;
  supersetGroupId?: string | null;
  targetRepMin?: number;
  targetRepMax?: number;
  targetRir?: number;
  sets: SetEntry[];
}

export interface WorkoutSession {
  id: string;
  name: string;
  splitId?: string | null;
  routineId?: string | null;
  gymId?: string | null;
  gymName?: string;
  startedAt: number; // epoch ms
  finishedAt?: number | null; // epoch ms
  durationSec: number;
  notes?: string;
  unit: WeightUnit;
  exercises: WorkoutExercise[];
  totalVolume: number;
  completedSets: number;
  prCount: number;
}

export interface RoutineExerciseTemplate {
  id: string;
  exerciseId: string;
  defaultSets: number;
  targetRepMin: number;
  targetRepMax: number;
  targetRir?: number;
  restSeconds: number;
  supersetGroupId?: string | null;
  notes?: string;
}

export interface RoutineTemplate {
  id: string;
  name: string;
  subtitle?: string;
  exercises: RoutineExerciseTemplate[];
}

export interface WorkoutSplit {
  id: string;
  name: string;
  description: string;
  daysPerWeek: number;
  routines: RoutineTemplate[];
  createdAt: number;
  isActive?: boolean;
  nextRoutineIndex: number;
}

export interface BodyMetricEntry {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: number;
  unit?: WeightUnit; // unit the bodyweight was logged in (older entries lack it; hydrate fills it in)
  bodyweight?: number | null;
  bodyFatPct?: number | null;
  waistIn?: number | null;
  chestIn?: number | null;
  armsIn?: number | null;
  thighsIn?: number | null;
  notes?: string;
}

export interface AppSettings {
  unit: WeightUnit;
  defaultRestSeconds: number;
  barbellWeightLbs: number;
  barbellWeightKg: number;
  intensityMetric: 'rir' | 'rpe' | 'off';
  autoStartRestTimer: boolean;
  soundEnabled: boolean;
  keepScreenAwake: boolean;
  weeklyGoalWorkouts: number;
}

export interface RestTimerState {
  active: boolean;
  startedAt: number;
  endsAt: number;
  totalSeconds: number;
  exerciseName?: string;
}

export interface RepForgePersistedState {
  version: number;
  settings: AppSettings;
  customExercises: Exercise[];
  splits: WorkoutSplit[];
  workouts: WorkoutSession[];
  activeWorkout: WorkoutSession | null;
  bodyMetrics: BodyMetricEntry[];
  exerciseNotes: Record<string, string>; // pinned per-exercise cues/seat settings
  exerciseVideoUrls?: Record<string, string>; // custom/override video links per exerciseId
  gyms?: GymProfile[];
  activeGymId?: string;
}

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest',
  upper_back: 'Upper Back',
  lats: 'Lats',
  front_delts: 'Front Delts',
  side_delts: 'Side Delts',
  rear_delts: 'Rear Delts',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  abs: 'Abs & Core',
  lower_back: 'Lower Back',
};

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbell',
  cable: 'Cable',
  machine: 'Machine',
  bodyweight: 'Bodyweight',
  smith: 'Smith Machine',
  kettlebell: 'Kettlebell',
  ez_bar: 'EZ Bar',
  band: 'Band',
};

export const SET_TYPE_META: Record<
  SetType,
  { badge: string; label: string; colorVar: string; countsAsWorking: boolean }
> = {
  normal: { badge: '', label: 'Working', colorVar: 'var(--text-secondary)', countsAsWorking: true },
  warmup: { badge: 'W', label: 'Warm-up', colorVar: 'var(--amber)', countsAsWorking: false },
  drop: { badge: 'D', label: 'Drop Set', colorVar: 'var(--cyan)', countsAsWorking: true },
  failure: { badge: 'F', label: 'To Failure', colorVar: 'var(--danger)', countsAsWorking: true },
  myo: { badge: 'M', label: 'Myo-Rep', colorVar: 'var(--cobalt-light)', countsAsWorking: true },
};
