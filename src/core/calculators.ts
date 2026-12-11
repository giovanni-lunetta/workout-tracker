import type { WeightUnit } from './types';

/**
 * Epley formula for estimated 1-rep max.
 * Caps reps at 15 where Epley remains reasonably predictive.
 */
export function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight * 10) / 10;
  const effectiveReps = Math.min(reps, 15);
  return Math.round(weight * (1 + effectiveReps / 30) * 10) / 10;
}

const KG_PER_LB = 0.45359237;

/** Converts and rounds to the nearest 0.5, for pre-filling loadable weights. */
export function convertWeight(value: number, from: WeightUnit, to: WeightUnit): number {
  if (from === to) return value;
  return Math.round(convertWeightPrecise(value, from, to) * 2) / 2;
}

/** Converts and rounds to 0.1, for analytics, PRs, and charts. */
export function convertWeightPrecise(value: number, from: WeightUnit, to: WeightUnit): number {
  if (from === to) return value;
  const raw = from === 'lbs' ? value * KG_PER_LB : value / KG_PER_LB;
  return Math.round(raw * 10) / 10;
}

export interface PlateSpec {
  weight: number;
  label: string;
  color: string;
  heightPct: number;
  widthPx: number;
}

export const LBS_PLATES: PlateSpec[] = [
  { weight: 45, label: '45', color: '#2563EB', heightPct: 100, widthPx: 22 },
  { weight: 35, label: '35', color: '#EAB308', heightPct: 88, widthPx: 20 },
  { weight: 25, label: '25', color: '#10B981', heightPct: 78, widthPx: 18 },
  { weight: 10, label: '10', color: '#E2E8F0', heightPct: 62, widthPx: 14 },
  { weight: 5, label: '5', color: '#EF4444', heightPct: 50, widthPx: 12 },
  { weight: 2.5, label: '2.5', color: '#94A3B8', heightPct: 40, widthPx: 10 },
];

export const KG_PLATES: PlateSpec[] = [
  { weight: 25, label: '25', color: '#EF4444', heightPct: 100, widthPx: 22 },
  { weight: 20, label: '20', color: '#2563EB', heightPct: 96, widthPx: 20 },
  { weight: 15, label: '15', color: '#EAB308', heightPct: 84, widthPx: 18 },
  { weight: 10, label: '10', color: '#10B981', heightPct: 72, widthPx: 16 },
  { weight: 5, label: '5', color: '#E2E8F0', heightPct: 58, widthPx: 13 },
  { weight: 2.5, label: '2.5', color: '#F97316', heightPct: 48, widthPx: 11 },
  { weight: 1.25, label: '1.25', color: '#94A3B8', heightPct: 40, widthPx: 9 },
];

export interface PlateCalculationResult {
  targetWeight: number;
  achievedWeight: number;
  barWeight: number;
  perSide: { plate: PlateSpec; count: number }[];
  remainder: number;
}

export function calculatePlates(
  targetWeight: number,
  barWeight: number,
  unit: WeightUnit,
  disabledWeights: number[] = []
): PlateCalculationResult {
  const catalog = (unit === 'lbs' ? LBS_PLATES : KG_PLATES).filter(
    (p) => !disabledWeights.includes(p.weight)
  );

  if (targetWeight <= barWeight) {
    return {
      targetWeight,
      achievedWeight: barWeight,
      barWeight,
      perSide: [],
      remainder: 0,
    };
  }

  let remainingPerSide = (targetWeight - barWeight) / 2;
  const perSide: { plate: PlateSpec; count: number }[] = [];

  for (const plate of catalog) {
    const count = Math.floor((remainingPerSide + 0.0001) / plate.weight);
    if (count > 0) {
      perSide.push({ plate, count });
      remainingPerSide -= count * plate.weight;
    }
  }

  const loadedPerSide = perSide.reduce((sum, item) => sum + item.plate.weight * item.count, 0);
  const achievedWeight = Math.round((barWeight + loadedPerSide * 2) * 100) / 100;

  return {
    targetWeight,
    achievedWeight,
    barWeight,
    perSide,
    remainder: Math.round(remainingPerSide * 2 * 100) / 100,
  };
}

export interface WarmupSetSuggestion {
  percent: number;
  weight: number;
  reps: number;
  note: string;
}

/**
 * Generates an evidence-based progressive warm-up ramp for a target working weight.
 */
export function generateWarmupSets(
  workingWeight: number,
  unit: WeightUnit,
  barWeight?: number
): WarmupSetSuggestion[] {
  const step = unit === 'lbs' ? 5 : 2.5;
  const minBar = barWeight ?? (unit === 'lbs' ? 45 : 20);
  const roundToStep = (val: number) => Math.max(minBar, Math.round(val / step) * step);

  if (workingWeight <= minBar * 1.15) {
    return [
      { percent: 50, weight: Math.max(0, Math.round((workingWeight * 0.6) / step) * step), reps: 8, note: 'Light groove set' },
    ];
  }

  const raw: { pct: number; reps: number; note: string }[] =
    workingWeight >= (unit === 'lbs' ? 185 : 85)
      ? [
          { pct: 0.4, reps: 10, note: 'Blood flow & bar path' },
          { pct: 0.6, reps: 6, note: 'Groove technique' },
          { pct: 0.78, reps: 3, note: 'Prime nervous system' },
          { pct: 0.9, reps: 1, note: 'Over-warm potention single' },
        ]
      : [
          { pct: 0.5, reps: 8, note: 'Blood flow & mobility' },
          { pct: 0.75, reps: 4, note: 'Prime working pattern' },
        ];

  const deduped: WarmupSetSuggestion[] = [];
  for (const item of raw) {
    const w = roundToStep(workingWeight * item.pct);
    if (w < workingWeight && !deduped.some((d) => d.weight === w)) {
      deduped.push({
        percent: Math.round(item.pct * 100),
        weight: w,
        reps: item.reps,
        note: item.note,
      });
    }
  }
  return deduped;
}
