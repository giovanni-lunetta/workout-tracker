import { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Edit3,
  GripVertical,
  Link2,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ExercisePickerModal } from '../components/ExercisePickerModal';
import { RoutinePreviewModal } from '../components/RoutinePreviewModal';
import { SmartNumInput } from '../components/SmartNumInput';
import type { RoutineExerciseTemplate, RoutineTemplate, WorkoutSplit } from '../core/types';
import { usePointerReorder } from '../hooks/usePointerReorder';
import { useStore } from '../store/useStore';

export function SplitsPage() {
  const splits = useStore((s) => s.splits);
  const getAllExercises = useStore((s) => s.getAllExercises);
  const setActiveSplit = useStore((s) => s.setActiveSplit);
  const createSplit = useStore((s) => s.createSplit);
  const deleteSplit = useStore((s) => s.deleteSplit);
  const duplicateSplit = useStore((s) => s.duplicateSplit);
  const upsertRoutine = useStore((s) => s.upsertRoutine);
  const deleteRoutine = useStore((s) => s.deleteRoutine);
  const startRoutineWorkout = useStore((s) => s.startRoutineWorkout);
  const setShowActiveWorkoutScreen = useStore((s) => s.setShowActiveWorkoutScreen);

  const [showNewSplit, setShowNewSplit] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDays, setNewDays] = useState(4);

  const [editingRoutine, setEditingRoutine] = useState<{
    splitId: string;
    routine: RoutineTemplate;
  } | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    split: WorkoutSplit;
    routine: RoutineTemplate;
  } | null>(null);
  const [showExPicker, setShowExPicker] = useState(false);

  const editorBodyRef = useRef<HTMLDivElement | null>(null);
  const editingExerciseIds = useMemo(
    () => (editingRoutine?.routine.exercises ?? []).map((e) => e.id),
    [editingRoutine?.routine.exercises]
  );

  const reorderEditingExercises = (fromIndex: number, toIndex: number) => {
    setEditingRoutine((prev) => {
      if (!prev || fromIndex === toIndex) return prev;
      const list = [...prev.routine.exercises];
      const [moved] = list.splice(fromIndex, 1);
      list.splice(toIndex, 0, moved);
      const cleaned = list.map((ex, idx) => {
        if (!ex.supersetGroupId) return ex;
        const prevSame = list[idx - 1]?.supersetGroupId === ex.supersetGroupId;
        const nextSame = list[idx + 1]?.supersetGroupId === ex.supersetGroupId;
        return prevSame || nextSame ? ex : { ...ex, supersetGroupId: null };
      });
      return { ...prev, routine: { ...prev.routine, exercises: cleaned } };
    });
  };

  const editorDrag = usePointerReorder({
    itemIds: editingExerciseIds,
    onReorder: reorderEditingExercises,
    scrollContainerRef: editorBodyRef,
  });

  const exMap = useMemo(() => new Map(getAllExercises().map((e) => [e.id, e])), [getAllExercises]);

  const handleCreateSplit = () => {
    if (!newName.trim()) return;
    const created = createSplit(newName, newDesc, newDays);
    setActiveSplit(created.id);
    setNewName('');
    setNewDesc('');
    setShowNewSplit(false);
  };

  const openNewRoutineEditor = (splitId: string) => {
    setEditingRoutine({
      splitId,
      routine: {
        id: `rt_${Date.now().toString(36)}`,
        name: '',
        subtitle: '',
        exercises: [],
      },
    });
  };

  const updateEditingExercise = (idx: number, patch: Partial<RoutineExerciseTemplate>) => {
    if (!editingRoutine) return;
    const exercises = editingRoutine.routine.exercises.map((e, i) =>
      i === idx ? { ...e, ...patch } : e
    );
    setEditingRoutine({
      ...editingRoutine,
      routine: { ...editingRoutine.routine, exercises },
    });
  };

  const toggleEditingSuperset = (idx: number) => {
    if (!editingRoutine || idx >= editingRoutine.routine.exercises.length - 1) return;
    const list = [...editingRoutine.routine.exercises];
    const cur = list[idx];
    const nxt = list[idx + 1];
    if (cur.supersetGroupId && cur.supersetGroupId === nxt.supersetGroupId) {
      list[idx] = { ...cur, supersetGroupId: null };
      list[idx + 1] = { ...nxt, supersetGroupId: null };
    } else {
      const gid = cur.supersetGroupId || nxt.supersetGroupId || `ss_${Date.now().toString(36)}`;
      list[idx] = { ...cur, supersetGroupId: gid };
      list[idx + 1] = { ...nxt, supersetGroupId: gid };
    }
    setEditingRoutine({
      ...editingRoutine,
      routine: { ...editingRoutine.routine, exercises: list },
    });
  };

  const handleSaveRoutine = () => {
    if (!editingRoutine || !editingRoutine.routine.name.trim()) return;
    upsertRoutine(editingRoutine.splitId, {
      ...editingRoutine.routine,
      // A rep range typed backwards (e.g. 12–8) is saved the right way round
      exercises: editingRoutine.routine.exercises.map((e) =>
        e.targetRepMin > e.targetRepMax ? { ...e, targetRepMin: e.targetRepMax, targetRepMax: e.targetRepMin } : e
      ),
      name: editingRoutine.routine.name.trim(),
      subtitle: editingRoutine.routine.subtitle?.trim(),
    });
    setEditingRoutine(null);
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Splits</h1>
          <p className="page-subtitle">Unlimited custom splits — zero paywalls</p>
        </div>
        <button
          id="new-split-btn"
          type="button"
          className="btn btn-primary btn-sm"
          style={{ borderRadius: 999 }}
          onClick={() => setShowNewSplit(true)}
        >
          <Plus size={15} /> New Split
        </button>
      </header>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {splits.map((split) => (
          <div
            key={split.id}
            className="ios-group"
            style={{
              borderColor: split.isActive ? 'rgba(77, 163, 255, 0.34)' : 'var(--border-subtle)',
            }}
          >
            {/* Split Header Block */}
            <div style={{ padding: '14px 16px 12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {split.isActive ? (
                    <span className="chip chip-cobalt" style={{ padding: '2px 8px', fontSize: 11 }}>
                      Active Split
                    </span>
                  ) : (
                    <span className="chip mono" style={{ padding: '2px 8px', fontSize: 11 }}>
                      {split.daysPerWeek}d / wk
                    </span>
                  )}
                  {split.isActive && (
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {split.daysPerWeek}d / wk
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                  <button
                    type="button"
                    className="btn-icon"
                    style={{ width: 30, height: 30, minHeight: 30 }}
                    onClick={() => duplicateSplit(split.id)}
                    title="Duplicate Split"
                    aria-label={`Duplicate ${split.name}`}
                  >
                    <Copy size={13} />
                  </button>
                  {splits.length > 1 && (
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 30, height: 30, minHeight: 30 }}
                      onClick={() => deleteSplit(split.id)}
                      title="Delete Split"
                      aria-label={`Delete ${split.name}`}
                    >
                      <Trash2 size={13} color="var(--danger)" />
                    </button>
                  )}
                </div>
              </div>

              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.25 }}>
                {split.name}
              </h2>
              {split.description && (
                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  {split.description}
                </p>
              )}

              {!split.isActive && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: 10 }}
                  onClick={() => setActiveSplit(split.id)}
                >
                  <CheckCircle2 size={14} /> Set as Active Split
                </button>
              )}
            </div>

            {/* Apple Inset Grouped Routine Day Rows (Zero Nested Cards) */}
            <div style={{ borderTop: '0.5px solid var(--border-subtle)' }}>
              {split.routines.map((rt, rIdx) => {
                const totalSets = rt.exercises.reduce((s, e) => s + e.defaultSets, 0);
                return (
                  <div key={rt.id} className="ios-row">
                    <button
                      type="button"
                      style={{ minWidth: 0, flex: 1, textAlign: 'left' }}
                      onClick={() => setPreviewTarget({ split, routine: rt })}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <span className="mono" style={{ fontSize: 11.5, color: 'var(--cobalt-bright)', fontWeight: 700, flexShrink: 0 }}>
                          D{rIdx + 1}
                        </span>
                        <span style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {rt.name}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                        <span className="mono">{rt.exercises.length} {rt.exercises.length === 1 ? 'lift' : 'lifts'}</span>
                        {' · '}
                        <span className="mono">{totalSets} {totalSets === 1 ? 'set' : 'sets'}</span>
                        {rt.subtitle && (
                          <span style={{ color: 'var(--text-muted)' }}> · {rt.subtitle.replace(/^~[\d.]+\s*min\s*·\s*/i, '')}</span>
                        )}
                      </div>
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn-icon"
                        style={{ width: 32, height: 32, minHeight: 32 }}
                        onClick={() => setEditingRoutine({ splitId: split.id, routine: JSON.parse(JSON.stringify(rt)) })}
                        aria-label={`Edit ${rt.name}`}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ padding: '0 10px', minHeight: 32, borderRadius: 999 }}
                        onClick={() => setPreviewTarget({ split, routine: rt })}
                        aria-label={`Preview and start ${rt.name}`}
                      >
                        <Play size={12} fill="currentColor" />
                      </button>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                className="ios-row"
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  color: 'var(--cobalt-bright)',
                  fontSize: 13.5,
                  fontWeight: 600,
                }}
                onClick={() => openNewRoutineEditor(split.id)}
              >
                <Plus size={15} /> Add Routine Day
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* New Split Modal */}
      {showNewSplit && (
        <div className="modal-backdrop" onClick={() => setShowNewSplit(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Split</h2>
              <button type="button" className="btn-icon" onClick={() => setShowNewSplit(false)}>
                <X size={17} />
              </button>
            </div>
            <div className="modal-body has-footer" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="field-label" htmlFor="new-split-name">Split Name</label>
                <input
                  id="new-split-name"
                  className="input"
                  placeholder="e.g., Arnold Split, PPL + Upper/Lower"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  autoFocus
                />
              </div>
              <div>
                <label className="field-label" htmlFor="new-split-desc">Focus / Notes</label>
                <input
                  id="new-split-desc"
                  className="input"
                  placeholder="e.g., 5-day hypertrophy block emphasizing arms & back"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Days Per Week</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[2, 3, 4, 5, 6, 7].map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`btn btn-sm mono ${newDays === d ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ flex: 1 }}
                      onClick={() => setNewDays(d)}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-primary btn-block"
                disabled={!newName.trim()}
                onClick={handleCreateSplit}
              >
                Create Split
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Routine Editor Modal (with Drag-and-Drop Reorder!) */}
      {editingRoutine && (
        <div className="modal-backdrop" onClick={() => setEditingRoutine(null)}>
          <div className="modal-sheet" style={{ height: '86dvh' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Routine Day</h2>
              <button type="button" className="btn-icon" onClick={() => setEditingRoutine(null)}>
                <X size={17} />
              </button>
            </div>

            <div
              className="modal-body has-footer"
              ref={editorBodyRef}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="field-label">Day Name</label>
                  <input
                    className="input"
                    placeholder="e.g., Push A"
                    value={editingRoutine.routine.name}
                    onChange={(e) =>
                      setEditingRoutine({
                        ...editingRoutine,
                        routine: { ...editingRoutine.routine, name: e.target.value },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="field-label">Target Focus</label>
                  <input
                    className="input"
                    placeholder="Chest · Shoulders"
                    value={editingRoutine.routine.subtitle ?? ''}
                    onChange={(e) =>
                      setEditingRoutine({
                        ...editingRoutine,
                        routine: { ...editingRoutine.routine, subtitle: e.target.value },
                      })
                    }
                  />
                </div>
              </div>

              <div className="section-label" style={{ margin: '6px 0 0' }}>
                <span>Exercises ({editingRoutine.routine.exercises.length}) · Drag to reorder</span>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ borderRadius: 999 }}
                  onClick={() => setShowExPicker(true)}
                >
                  <Plus size={14} /> Add Lift
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {editingRoutine.routine.exercises.map((item, idx) => {
                  const ex = exMap.get(item.exerciseId);
                  const nextItem = editingRoutine.routine.exercises[idx + 1];
                  const isSupersetNext = !!item.supersetGroupId && nextItem?.supersetGroupId === item.supersetGroupId;
                  const isCardDragging = editorDrag.draggingId === item.id;
                  const isDimmed = editorDrag.isDragging && !isCardDragging;
                  const handleProps = editorDrag.getHandleProps(idx, item.id);

                  return (
                    <div
                      key={item.id}
                      ref={editorDrag.registerItemRef(item.id)}
                      className={`exercise-card-wrap ${isDimmed ? 'is-drag-dimmed' : ''}`}
                    >
                      {editorDrag.indicatorGap === idx && <div className="drop-indicator" />}
                      <div
                        className={`card-compact exercise-card ${isCardDragging ? 'is-dragging' : ''}`}
                        style={{
                          background: 'var(--bg-elevated)',
                          borderLeft: item.supersetGroupId ? '3px solid var(--cyan)' : undefined,
                          marginBottom: 8,
                          transform: isCardDragging
                            ? `translate3d(0, ${editorDrag.dragOffsetY}px, 0) scale(1.015)`
                            : undefined,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 6 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0, flex: 1 }}>
                            <button
                              type="button"
                              className="drag-handle"
                              style={{ ...handleProps.style, width: 24, height: 28, marginLeft: -4 }}
                              onPointerDown={handleProps.onPointerDown}
                              aria-label={`Drag to reorder ${ex?.name ?? item.exerciseId}`}
                            >
                              <GripVertical size={15} />
                            </button>
                            <strong style={{ fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {ex?.name ?? item.exerciseId}
                            </strong>
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexShrink: 0, alignItems: 'center' }}>
                            {idx < editingRoutine.routine.exercises.length - 1 && (
                              <button
                                type="button"
                                className={`chip ${isSupersetNext ? 'chip-cobalt' : ''}`}
                                style={{ padding: '2px 7px', fontSize: 10.5 }}
                                onClick={() => toggleEditingSuperset(idx)}
                              >
                                <Link2 size={11} /> SS
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRoutine({
                                  ...editingRoutine,
                                  routine: {
                                    ...editingRoutine.routine,
                                    exercises: editingRoutine.routine.exercises.filter((_, i) => i !== idx),
                                  },
                                });
                              }}
                              aria-label="Remove lift"
                            >
                              <Trash2 size={14} color="var(--danger)" />
                            </button>
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                          <div>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>SETS</span>
                            <SmartNumInput
                              value={item.defaultSets}
                              onCommit={(val) => {
                                // Ignore the empty field while typing; keep the last value until a number is entered
                                if (val !== null) updateEditingExercise(idx, { defaultSets: Math.max(1, val) });
                              }}
                            />
                          </div>
                          <div>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>MIN REP</span>
                            <SmartNumInput
                              value={item.targetRepMin}
                              onCommit={(val) => {
                                // Ignore the empty field while typing; keep the last value until a number is entered
                                if (val !== null) updateEditingExercise(idx, { targetRepMin: Math.max(1, val) });
                              }}
                            />
                          </div>
                          <div>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>MAX REP</span>
                            <SmartNumInput
                              value={item.targetRepMax}
                              onCommit={(val) => {
                                // Ignore the empty field while typing; keep the last value until a number is entered
                                if (val !== null) updateEditingExercise(idx, { targetRepMax: Math.max(1, val) });
                              }}
                            />
                          </div>
                          <div>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>REST (S)</span>
                            <SmartNumInput
                              value={item.restSeconds}
                              onCommit={(val) => {
                                // Ignore the empty field while typing; keep the last value until a number is entered
                                if (val !== null) updateEditingExercise(idx, { restSeconds: Math.max(15, val) });
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {editorDrag.indicatorGap === editingRoutine.routine.exercises.length && (
                  <div className="drop-indicator" />
                )}
                {editingRoutine.routine.exercises.length === 0 && (
                  <div className="empty-state" style={{ padding: 20, fontSize: 13 }}>
                    Tap "Add Lift" to build out this routine day.
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer">
              {splits
                .find((s) => s.id === editingRoutine.splitId)
                ?.routines.some((r) => r.id === editingRoutine.routine.id) && (
                <button
                  type="button"
                  className="btn btn-danger-soft"
                  onClick={() => {
                    deleteRoutine(editingRoutine.splitId, editingRoutine.routine.id);
                    setEditingRoutine(null);
                  }}
                  aria-label="Delete routine day"
                >
                  <Trash2 size={16} />
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={!editingRoutine.routine.name.trim()}
                onClick={handleSaveRoutine}
              >
                Save Routine Day
              </button>
            </div>
          </div>
        </div>
      )}

      {showExPicker && editingRoutine && (
        <ExercisePickerModal
          title="Add Exercise to Routine"
          onSelect={(ex) => {
            const nextItem: RoutineExerciseTemplate = {
              id: `re_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
              exerciseId: ex.id,
              defaultSets: 3,
              targetRepMin: 8,
              targetRepMax: 12,
              targetRir: 2,
              restSeconds: 120,
            };
            setEditingRoutine({
              ...editingRoutine,
              routine: {
                ...editingRoutine.routine,
                exercises: [...editingRoutine.routine.exercises, nextItem],
              },
            });
          }}
          onClose={() => setShowExPicker(false)}
        />
      )}
      {previewTarget && (
        <RoutinePreviewModal
          split={previewTarget.split}
          routine={previewTarget.routine}
          onConfirmStart={() => startRoutineWorkout(previewTarget.split.id, previewTarget.routine.id)}
          onResumeActive={() => setShowActiveWorkoutScreen(true)}
          onClose={() => setPreviewTarget(null)}
        />
      )}
    </div>
  );
}
