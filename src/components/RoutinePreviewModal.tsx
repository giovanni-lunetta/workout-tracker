import { useMemo } from 'react';
import { Clock, Play, Video, X } from 'lucide-react';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../core/types';
import type { RoutineTemplate, WorkoutSplit } from '../core/types';
import { useStore } from '../store/useStore';

interface RoutinePreviewModalProps {
  split: WorkoutSplit;
  routine: RoutineTemplate;
  onConfirmStart: () => void;
  onResumeActive: () => void;
  onClose: () => void;
}

export function RoutinePreviewModal({
  split,
  routine,
  onConfirmStart,
  onResumeActive,
  onClose,
}: RoutinePreviewModalProps) {
  const activeWorkout = useStore((s) => s.activeWorkout);
  const customExercises = useStore((s) => s.customExercises);
  const exerciseVideoUrls = useStore((s) => s.exerciseVideoUrls);
  const getAllExercises = useStore((s) => s.getAllExercises);

  const exMap = useMemo(
    () => new Map(getAllExercises().map((e) => [e.id, e])),
    [getAllExercises, customExercises, exerciseVideoUrls]
  );

  // Compute readable pair labels (1A/1B, 2A/2B...) for linked supersets
  const supersetBadges = useMemo(() => {
    const groupNumbers = new Map<string, number>();
    const groupCounts = new Map<string, number>();
    let nextGroupNum = 1;

    return routine.exercises.map((item, idx) => {
      const prev = routine.exercises[idx - 1];
      const next = routine.exercises[idx + 1];
      const isLinkedNext = !!item.supersetGroupId && next?.supersetGroupId === item.supersetGroupId;
      const isLinkedPrev = !!item.supersetGroupId && prev?.supersetGroupId === item.supersetGroupId;
      if (!item.supersetGroupId || (!isLinkedNext && !isLinkedPrev)) {
        return { label: null as string | null, isLinkedNext: false, isLinkedPrev: false };
      }
      if (!groupNumbers.has(item.supersetGroupId)) {
        groupNumbers.set(item.supersetGroupId, nextGroupNum++);
      }
      const num = groupNumbers.get(item.supersetGroupId)!;
      const letterIdx = groupCounts.get(item.supersetGroupId) ?? 0;
      groupCounts.set(item.supersetGroupId, letterIdx + 1);
      const letter = String.fromCharCode(65 + letterIdx);
      return { label: `${num}${letter}`, isLinkedNext, isLinkedPrev };
    });
  }, [routine.exercises]);

  const totalSets = routine.exercises.reduce((sum, e) => sum + e.defaultSets, 0);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" style={{ maxHeight: '86dvh' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--cobalt-bright)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {split.name}
            </div>
            <h2 className="modal-title" style={{ marginTop: 2 }}>{routine.name}</h2>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close workout preview">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body has-footer" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            {routine.subtitle && (
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', flex: '1 1 200px' }}>
                {routine.subtitle}
              </p>
            )}
            <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
              <span className="chip chip-cobalt mono" style={{ padding: '3px 9px', fontSize: 11 }}>
                {routine.exercises.length} lifts
              </span>
              <span className="chip mono" style={{ padding: '3px 9px', fontSize: 11 }}>
                {totalSets} {totalSets === 1 ? 'set' : 'sets'}
              </span>
            </div>
          </div>

          {activeWorkout && (
            <div
              className="card-compact"
              style={{
                background: 'var(--amber-dim)',
                borderColor: 'hsla(38, 96%, 56%, 0.35)',
                color: 'var(--amber)',
                fontSize: 12.5,
              }}
            >
              You already have <strong>{activeWorkout.name}</strong> in progress ({activeWorkout.completedSets} {activeWorkout.completedSets === 1 ? 'set' : 'sets'} logged). Finish or discard it before starting a new session.
            </div>
          )}

          {/* Exercise Breakdown List */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {routine.exercises.map((item, idx) => {
              const ex = exMap.get(item.exerciseId);
              const ss = supersetBadges[idx];
              const inSuperset = Boolean(ss.label);

              const repLabel =
                ex?.trackingType === 'duration'
                  ? item.targetRepMin === item.targetRepMax
                    ? `${item.targetRepMin}s`
                    : `${item.targetRepMin}–${item.targetRepMax}s`
                  : item.targetRepMin === item.targetRepMax
                    ? `${item.targetRepMin} reps`
                    : `${item.targetRepMin}–${item.targetRepMax} reps`;

              return (
                <div
                  key={item.id}
                  className="card-compact"
                  style={{
                    background: 'var(--bg-input)',
                    borderLeft: inSuperset ? '3px solid var(--cyan)' : undefined,
                    marginBottom: ss.isLinkedNext ? 3 : 8,
                    borderBottomLeftRadius: ss.isLinkedNext ? 6 : undefined,
                    borderBottomRightRadius: ss.isLinkedNext ? 6 : undefined,
                    borderTopLeftRadius: ss.isLinkedPrev ? 6 : undefined,
                    borderTopRightRadius: ss.isLinkedPrev ? 6 : undefined,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7 }}>
                        {ss.label && (
                          <span
                            className="mono"
                            style={{
                              background: 'var(--cyan-dim)',
                              color: 'var(--cyan)',
                              padding: '2px 6px',
                              borderRadius: 6,
                              fontSize: 10.5,
                              fontWeight: 700,
                              flexShrink: 0,
                              marginTop: 1,
                            }}
                          >
                            {ss.label}
                          </span>
                        )}
                        <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                          {ex?.name ?? item.exerciseId}
                        </span>
                      </div>

                      {/* Two clean metadata groups — never leaves an orphaned middot on wrap */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 5, fontSize: 12, color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                        <span className="mono" style={{ color: 'var(--cobalt-bright)', fontWeight: 700 }}>
                          {item.defaultSets} × {repLabel}
                        </span>
                        <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Clock size={11} /> {ss.isLinkedNext ? 'No rest' : `${item.restSeconds}s`}
                        </span>
                        {ex && (
                          <span style={{ color: 'var(--text-muted)' }}>
                            {MUSCLE_LABELS[ex.primaryMuscle]} · {EQUIPMENT_LABELS[ex.equipment]}
                          </span>
                        )}
                      </div>
                    </div>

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
                          borderColor: 'hsla(221, 96%, 56%, 0.3)',
                          color: 'var(--cobalt-bright)',
                          flexShrink: 0,
                        }}
                        aria-label={`Watch form video for ${ex.name}`}
                        title={ex.videoLabel ?? 'Watch Form Video'}
                      >
                        <Video size={14} />
                      </a>
                    )}
                  </div>

                  {item.notes && (
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 6, lineHeight: 1.4 }}>
                      {item.notes}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Dedicated Non-Overlapping Footer */}
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
            Cancel
          </button>
          {activeWorkout ? (
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 2 }}
              onClick={() => {
                onClose();
                onResumeActive();
              }}
            >
              <Play size={16} fill="currentColor" />
              Resume Current
            </button>
          ) : (
            <button
              id="confirm-begin-workout-btn"
              type="button"
              className="btn btn-primary"
              style={{ flex: 2 }}
              onClick={() => {
                onConfirmStart();
                onClose();
              }}
            >
              <Play size={16} fill="currentColor" />
              Begin Workout
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
