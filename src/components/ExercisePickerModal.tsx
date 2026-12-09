import { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../core/types';
import type { EquipmentType, Exercise, ExerciseTrackingType, MuscleGroup } from '../core/types';
import { useStore } from '../store/useStore';

interface ExercisePickerModalProps {
  title?: string;
  initialMuscle?: MuscleGroup | 'all';
  recommendedIds?: string[];
  onSelect: (exercise: Exercise) => void;
  onClose: () => void;
}

const MUSCLE_FILTER_LIST: (MuscleGroup | 'all')[] = [
  'all',
  'chest',
  'lats',
  'upper_back',
  'front_delts',
  'side_delts',
  'rear_delts',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'abs',
];

export function ExercisePickerModal({
  title = 'Add Exercise',
  initialMuscle = 'all',
  recommendedIds = [],
  onSelect,
  onClose,
}: ExercisePickerModalProps) {
  const getAllExercises = useStore((s) => s.getAllExercises);
  const addCustomExercise = useStore((s) => s.addCustomExercise);

  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'all'>(initialMuscle);
  const [creating, setCreating] = useState(false);

  // Custom exercise form
  const [customName, setCustomName] = useState('');
  const [customPrimary, setCustomPrimary] = useState<MuscleGroup>('chest');
  const [customEquip, setCustomEquip] = useState<EquipmentType>('dumbbell');
  const [customType, setCustomType] = useState<ExerciseTrackingType>('weight_reps');
  const [customCues, setCustomCues] = useState('');
  const [customVideoUrl, setCustomVideoUrl] = useState('');

  const allExercises = getAllExercises();

  const recommendedExercises = useMemo(() => {
    if (recommendedIds.length === 0 || query.trim()) return [];
    return recommendedIds
      .map((id) => allExercises.find((e) => e.id === id))
      .filter((e): e is Exercise => Boolean(e));
  }, [allExercises, recommendedIds, query]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (muscleFilter !== 'all' && ex.primaryMuscle !== muscleFilter && !ex.secondaryMuscles.includes(muscleFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        MUSCLE_LABELS[ex.primaryMuscle].toLowerCase().includes(q) ||
        EQUIPMENT_LABELS[ex.equipment].toLowerCase().includes(q)
      );
    });
  }, [allExercises, muscleFilter, query]);

  const handleCreateCustom = () => {
    if (!customName.trim()) return;
    const trimmedUrl = customVideoUrl.trim();
    const created = addCustomExercise({
      name: customName.trim(),
      primaryMuscle: customPrimary,
      secondaryMuscles: [],
      equipment: customEquip,
      trackingType: customType,
      cues: customCues.trim() || 'Custom movement.',
      videoUrl: trimmedUrl || undefined,
      videoLabel: trimmedUrl ? 'Watch Video' : undefined,
      defaultIncrementLbs: 5,
      defaultIncrementKg: 2.5,
    });
    onSelect(created);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" style={{ height: '84dvh' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{creating ? 'New Custom Exercise' : title}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            {!creating && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setCreating(true)}
              >
                <Plus size={14} /> Custom
              </button>
            )}
            <button type="button" className="btn-icon" onClick={onClose} aria-label="Close exercise picker">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
          {creating ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="field-label" htmlFor="custom-ex-name">Exercise Name</label>
                <input
                  id="custom-ex-name"
                  className="input"
                  placeholder="e.g., Pendulum Squat, Cable Y-Raise"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  autoFocus
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="field-label" htmlFor="custom-ex-muscle">Primary Muscle</label>
                  <select
                    id="custom-ex-muscle"
                    className="input"
                    value={customPrimary}
                    onChange={(e) => setCustomPrimary(e.target.value as MuscleGroup)}
                  >
                    {(Object.keys(MUSCLE_LABELS) as MuscleGroup[]).map((m) => (
                      <option key={m} value={m}>{MUSCLE_LABELS[m]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="field-label" htmlFor="custom-ex-equip">Equipment</label>
                  <select
                    id="custom-ex-equip"
                    className="input"
                    value={customEquip}
                    onChange={(e) => setCustomEquip(e.target.value as EquipmentType)}
                  >
                    {(Object.keys(EQUIPMENT_LABELS) as EquipmentType[]).map((eq) => (
                      <option key={eq} value={eq}>{EQUIPMENT_LABELS[eq]}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="custom-ex-type">Tracking Type</label>
                <select
                  id="custom-ex-type"
                  className="input"
                  value={customType}
                  onChange={(e) => setCustomType(e.target.value as ExerciseTrackingType)}
                >
                  <option value="weight_reps">Weight × Reps</option>
                  <option value="bodyweight_reps">Bodyweight (+ optional load)</option>
                  <option value="assisted_bodyweight">Assisted Bodyweight</option>
                  <option value="duration">Timed Hold (seconds)</option>
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="custom-ex-video">Form Video Link (Optional — YouTube, etc.)</label>
                <input
                  id="custom-ex-video"
                  type="url"
                  className="input"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={customVideoUrl}
                  onChange={(e) => setCustomVideoUrl(e.target.value)}
                />
              </div>

              <div>
                <label className="field-label" htmlFor="custom-ex-cues">Form Cues / Notes (Optional)</label>
                <textarea
                  id="custom-ex-cues"
                  className="textarea"
                  placeholder="Seat height, grip width, pause cue..."
                  value={customCues}
                  onChange={(e) => setCustomCues(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setCreating(false)}>
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 2 }}
                  disabled={!customName.trim()}
                  onClick={handleCreateCustom}
                >
                  Save & Select
                </button>
              </div>
            </div>
          ) : (
            <>
              <div style={{ position: 'relative' }}>
                <Search
                  size={16}
                  style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                />
                <input
                  className="input"
                  style={{ paddingLeft: 38 }}
                  placeholder="Search exercises, muscles, or equipment..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              <div className="h-scroll" style={{ flexShrink: 0 }}>
                {MUSCLE_FILTER_LIST.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`chip ${muscleFilter === m ? 'chip-cobalt' : ''}`}
                    style={{ padding: '6px 12px' }}
                    onClick={() => setMuscleFilter(m)}
                  >
                    {m === 'all' ? 'All Muscles' : MUSCLE_LABELS[m]}
                  </button>
                ))}
              </div>

              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, paddingBottom: 16 }}>
                {recommendedExercises.length > 0 && (
                  <>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--emerald)', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 2 }}>
                      Approved Joint-Safe Swaps
                    </div>
                    {recommendedExercises.map((ex) => (
                      <button
                        key={`rec_${ex.id}`}
                        type="button"
                        className="card-compact"
                        style={{
                          textAlign: 'left',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          borderColor: 'hsla(156, 76%, 46%, 0.35)',
                          background: 'hsla(156, 40%, 10%, 0.35)',
                        }}
                        onClick={() => {
                          onSelect(ex);
                          onClose();
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--text-primary)' }}>
                            {ex.name}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--emerald)', marginTop: 2 }}>
                            Approved Swap · {EQUIPMENT_LABELS[ex.equipment]}
                          </div>
                        </div>
                        <Plus size={18} color="var(--emerald)" style={{ flexShrink: 0 }} />
                      </button>
                    ))}
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 6 }}>
                      All Exercises
                    </div>
                  </>
                )}

                {filtered.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    className="card-compact"
                    style={{
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                    onClick={() => {
                      onSelect(ex);
                      onClose();
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--text-primary)' }}>
                        {ex.name}
                        {ex.isCustom && (
                          <span className="chip chip-cobalt" style={{ marginLeft: 8, padding: '1px 7px', fontSize: 10 }}>
                            Custom
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {MUSCLE_LABELS[ex.primaryMuscle]} · {EQUIPMENT_LABELS[ex.equipment]}
                      </div>
                    </div>
                    <Plus size={18} color="var(--cobalt-bright)" style={{ flexShrink: 0 }} />
                  </button>
                ))}
                {filtered.length === 0 && (
                  <div className="empty-state">
                    <p style={{ margin: '0 0 12px' }}>No matching exercises found.</p>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setCustomName(query);
                        setCreating(true);
                      }}
                    >
                      <Plus size={14} /> Create "{query || 'Custom Exercise'}"
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
