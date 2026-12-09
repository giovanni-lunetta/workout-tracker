import { useMemo } from 'react';
import { Clock, Play, PlayCircle, X } from 'lucide-react';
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

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {routine.subtitle && (
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
              {routine.subtitle}
            </p>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="chip chip-cobalt mono">{routine.exercises.length} exercises</span>
            <span className="chip mono">{totalSets} total sets</span>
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
              You already have <strong>{activeWorkout.name}</strong> in progress ({activeWorkout.completedSets} sets logged). Finish or discard it before starting a new session.
            </div>
          )}

          {/* Exercise Breakdown List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {routine.exercises.map((item, idx) => {
              const ex = exMap.get(item.exerciseId);
              const prev = routine.exercises[idx - 1];
              const next = routine.exercises[idx + 1];
              const inSuperset =
                !!item.supersetGroupId &&
                (prev?.supersetGroupId === item.supersetGroupId || next?.supersetGroupId === item.supersetGroupId);

              const repLabel =
                item.targetRepMin === item.targetRepMax
                  ? `${item.targetRepMin} reps`
                  : `${item.targetRepMin}–${item.targetRepMax} reps`;

              return (
                <div
                  key={item.id}
                  className="card-compact"
                  style={{
                    background: 'var(--bg-input)',
                    borderLeft: inSuperset ? '3px solid var(--cyan)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                          {ex?.name ?? item.exerciseId}
                        </span>
                        {inSuperset && (
                          <span
                            className="chip"
                            style={{
                              background: 'var(--cyan-dim)',
                              color: 'var(--cyan)',
                              borderColor: 'transparent',
                              padding: '1px 6px',
                              fontSize: 10,
                            }}
                          >
                            Superset
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span className="mono" style={{ color: 'var(--cobalt-bright)', fontWeight: 700 }}>
                          {item.defaultSets} × {repLabel}
                        </span>
                        <span>·</span>
                        <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Clock size={11} /> {item.restSeconds}s
                        </span>
                        {ex && (
                          <>
                            <span>·</span>
                            <span>{MUSCLE_LABELS[ex.primaryMuscle]} ({EQUIPMENT_LABELS[ex.equipment]})</span>
                          </>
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
                          borderColor: 'hsla(221, 96%, 56%, 0.35)',
                          color: 'var(--cobalt-bright)',
                          flexShrink: 0,
                        }}
                        aria-label={`Watch video for ${ex.name}`}
                        title={ex.videoLabel ?? 'Watch Form Video'}
                      >
                        <PlayCircle size={15} />
                      </a>
                    )}
                  </div>

                  {item.notes && (
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 5, lineHeight: 1.35 }}>
                      {item.notes}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Explicit Start Confirmation Footer */}
          <div style={{ display: 'flex', gap: 10, paddingTop: 8, position: 'sticky', bottom: 0, background: 'var(--bg-surface)', paddingBottom: 4 }}>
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
    </div>
  );
}
