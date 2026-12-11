import { computeSessionTotals } from './analytics';
import { convertWeightPrecise } from './calculators';
import type {
  Exercise,
  RepForgePersistedState,
  SetEntry,
  SetType,
  WeightUnit,
  WorkoutExercise,
  WorkoutSession,
} from './types';

function escapeCsvCell(val: string | number | null | undefined): string {
  const str = val === null || val === undefined ? '' : String(val);
  // Quote anything the importer could read as a delimiter or line break (it also accepts ';'-separated files).
  if (/[,;"\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports all completed workouts in a clean standard CSV format compatible with spreadsheets.
 */
export function exportWorkoutsToCSV(
  workouts: WorkoutSession[],
  exercises: Exercise[]
): string {
  const exMap = new Map(exercises.map((e) => [e.id, e.name]));
  const header = [
    'Date',
    'Workout Name',
    'Duration (min)',
    'Exercise Name',
    'Set Order',
    'Set Type',
    'Weight',
    'Unit',
    'Reps',
    'RIR',
    'RPE',
    'Notes',
  ];

  const rows: string[] = [header.join(',')];

  const sorted = [...workouts]
    .filter((w) => w.finishedAt)
    .sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt));

  for (const w of sorted) {
    const dateStr = new Date(w.startedAt).toISOString();
    const durationMin = Math.round(w.durationSec / 60);

    for (const ex of w.exercises) {
      const exName = exMap.get(ex.exerciseId) ?? ex.exerciseId;
      ex.sets.forEach((s, idx) => {
        if (!s.completed) return;
        rows.push(
          [
            dateStr,
            w.name,
            durationMin,
            exName,
            idx + 1,
            s.type,
            s.weight ?? '',
            w.unit,
            s.reps ?? '',
            s.rir ?? '',
            s.rpe ?? '',
            ex.notes ?? '',
          ]
            .map(escapeCsvCell)
            .join(',')
        );
      });
    }
  }

  return rows.join('\n');
}

export function exportFullBackupJSON(state: RepForgePersistedState): string {
  return JSON.stringify(state, null, 2);
}

export function parseFullBackupJSON(raw: string): RepForgePersistedState {
  const parsed = JSON.parse(raw) as Partial<RepForgePersistedState>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.splits) || !Array.isArray(parsed.workouts)) {
    throw new Error('Invalid Tempo backup JSON format.');
  }
  return parsed as RepForgePersistedState;
}

/** Picks ',' or ';' by counting unquoted occurrences in the header line (some locales export ';'). */
function detectDelimiter(text: string): ',' | ';' {
  let commas = 0;
  let semicolons = 0;
  let inQuotes = false;
  for (const ch of text) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && (ch === '\n' || ch === '\r')) break;
    else if (!inQuotes && ch === ',') commas++;
    else if (!inQuotes && ch === ';') semicolons++;
  }
  return semicolons > commas ? ';' : ',';
}

/**
 * RFC-4180 aware CSV parser supporting quoted fields and delimiters inside quotes.
 */
function parseCsvRows(text: string): string[][] {
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }

  return rows;
}

function normalizeSetType(raw: string | undefined): SetType {
  const v = (raw ?? '').toLowerCase();
  if (v.includes('warm') || v === 'w') return 'warmup';
  if (v.includes('drop') || v === 'd') return 'drop';
  if (v.includes('fail') || v === 'f') return 'failure';
  if (v.includes('myo') || v === 'm') return 'myo';
  return 'normal';
}

export interface CsvImportResult {
  workouts: WorkoutSession[];
  newCustomExercises: Exercise[];
  sourceFormat: 'hevy' | 'strong' | 'tempo' | 'generic';
}

/**
 * Smart importer supporting Hevy CSV, Strong CSV, and Tempo CSV exports.
 * Automatically matches existing exercises by name or creates custom exercises for unmatched lifts.
 */
export function importWorkoutsFromCSV(
  csvText: string,
  existingExercises: Exercise[],
  defaultUnit: WeightUnit
): CsvImportResult {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('CSV file appears to be empty.');
  }

  const headers = rows[0].map((h) => h.toLowerCase().trim());
  const findCol = (...candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

  const isHevy = headers.includes('start_time') && headers.includes('exercise_title');
  const isStrong = headers.includes('workout name') && headers.includes('exercise name') && headers.includes('set order');
  const isTempo = headers.includes('workout name') && headers.includes('rir');

  const sourceFormat: CsvImportResult['sourceFormat'] = isHevy
    ? 'hevy'
    : isTempo
      ? 'tempo'
      : isStrong
        ? 'strong'
        : 'generic';

  const dateIdx = findCol('start_time', 'date');
  const titleIdx = findCol('title', 'workout name');
  const exIdx = findCol('exercise_title', 'exercise name', 'exercise');
  const typeIdx = findCol('set_type', 'set type');
  const weightIdx = findCol('weight_lbs', 'weight_kg', 'weight');
  const repsIdx = findCol('reps');
  const rpeIdx = findCol('rpe');
  const rirIdx = findCol('rir');
  const notesIdx = findCol('exercise_notes', 'notes', 'workout notes');
  const unitIdx = headers.findIndex((h) => h === 'unit' || h === 'weight unit');
  const parseUnit = (raw: string | undefined): WeightUnit | null => {
    const v = (raw ?? '').toLowerCase().trim();
    if (v === 'kg' || v === 'kgs') return 'kg';
    if (v === 'lb' || v === 'lbs') return 'lbs';
    return null;
  };

  if (exIdx === -1 || repsIdx === -1) {
    throw new Error('Could not recognize Exercise and Reps columns. Supported formats: Hevy, Strong, or Tempo CSV.');
  }

  const detectedUnit: WeightUnit = headers.some((h) => h.includes('_kg'))
    ? 'kg'
    : headers.some((h) => h.includes('_lbs'))
      ? 'lbs'
      : defaultUnit;

  // Match on the exact name, or on the same set of words in any order
  // ("Bench Press (Barbell)" = "Barbell Bench Press"). No substring guessing: "Row" must not become some other row.
  const nameKey = (name: string) => name.toLowerCase().trim();
  const wordsKey = (name: string) =>
    name
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
      .sort()
      .join(' ');
  const exByName = new Map<string, Exercise>();
  const exByWords = new Map<string, Exercise>();
  for (const ex of existingExercises) {
    exByName.set(nameKey(ex.name), ex);
    if (!exByWords.has(wordsKey(ex.name))) exByWords.set(wordsKey(ex.name), ex);
  }
  const newCustomExercises: Exercise[] = [];

  const getOrCreateExercise = (name: string): Exercise => {
    const key = nameKey(name);
    const found = exByName.get(key) ?? exByWords.get(wordsKey(name));
    if (found) return found;

    const custom: Exercise = {
      id: `custom_imp_${key.replace(/[^a-z0-9]+/g, '_')}_${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      primaryMuscle: 'chest',
      secondaryMuscles: [],
      equipment: 'machine',
      trackingType: 'weight_reps',
      cues: 'Imported from CSV.',
      isCustom: true,
    };
    exByName.set(key, custom);
    exByWords.set(wordsKey(name), custom);
    newCustomExercises.push(custom);
    return custom;
  };

  const sessionMap = new Map<string, { session: WorkoutSession; exOrder: Map<string, WorkoutExercise> }>();

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const exName = r[exIdx];
    if (!exName) continue;

    const rawDate = dateIdx >= 0 ? r[dateIdx] : '';
    const parsedTs = Date.parse(rawDate) || Date.now() - i * 1000;
    const title = (titleIdx >= 0 && r[titleIdx]) || 'Imported Workout';
    const sessionKey = `${rawDate.slice(0, 16)}__${title}`;
    const rowUnit = (unitIdx >= 0 ? parseUnit(r[unitIdx]) : null) ?? detectedUnit;

    let bucket = sessionMap.get(sessionKey);
    if (!bucket) {
      const session: WorkoutSession = {
        id: `imp_${parsedTs}_${Math.random().toString(36).slice(2, 6)}`,
        name: title,
        startedAt: parsedTs,
        finishedAt: parsedTs + 50 * 60 * 1000,
        durationSec: 50 * 60,
        unit: rowUnit,
        exercises: [],
        totalVolume: 0,
        completedSets: 0,
        prCount: 0,
      };
      bucket = { session, exOrder: new Map() };
      sessionMap.set(sessionKey, bucket);
    }

    const exercise = getOrCreateExercise(exName);
    let we = bucket.exOrder.get(exercise.id);
    if (!we) {
      we = {
        id: `imp_ex_${bucket.session.exercises.length}_${exercise.id}`,
        exerciseId: exercise.id,
        restSeconds: 120,
        notes: notesIdx >= 0 ? r[notesIdx] : undefined,
        sets: [],
      };
      bucket.exOrder.set(exercise.id, we);
      bucket.session.exercises.push(we);
    }

    const rawWeight = weightIdx >= 0 && r[weightIdx] !== '' ? Number(r[weightIdx]) : null;
    const weightVal =
      rawWeight !== null && rowUnit !== bucket.session.unit
        ? convertWeightPrecise(rawWeight, rowUnit, bucket.session.unit)
        : rawWeight;
    const repsVal = r[repsIdx] !== '' ? Number(r[repsIdx]) : null;
    const rpeVal = rpeIdx >= 0 && r[rpeIdx] !== '' ? Number(r[rpeIdx]) : null;
    const rirVal = rirIdx >= 0 && r[rirIdx] !== '' ? Number(r[rirIdx]) : rpeVal ? Math.max(0, 10 - rpeVal) : null;

    const setEntry: SetEntry = {
      id: `imp_s_${i}_${we.sets.length}`,
      type: normalizeSetType(typeIdx >= 0 ? r[typeIdx] : undefined),
      weight: Number.isFinite(weightVal) ? weightVal : null,
      reps: Number.isFinite(repsVal) ? repsVal : null,
      rpe: Number.isFinite(rpeVal) ? rpeVal : null,
      rir: Number.isFinite(rirVal) ? rirVal : null,
      completed: true,
      completedAt: parsedTs,
    };
    we.sets.push(setEntry);
  }

  const workouts = Array.from(sessionMap.values()).map(({ session }) => {
    const totals = computeSessionTotals(session);
    return {
      ...session,
      totalVolume: totals.totalVolume,
      completedSets: totals.completedSets,
    };
  });

  return { workouts, newCustomExercises, sourceFormat };
}
