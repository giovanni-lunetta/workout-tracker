import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Dumbbell,
  Layers,
  MapPin,
  RotateCcw,
  Trash2,
  Trophy,
} from 'lucide-react';
import { formatDateKey } from '../core/analytics';
import { SET_TYPE_META } from '../core/types';
import type { WorkoutSession } from '../core/types';
import { useStore } from '../store/useStore';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function HistoryPage() {
  const workouts = useStore((s) => s.workouts);
  const getAllExercises = useStore((s) => s.getAllExercises);
  const deleteWorkout = useStore((s) => s.deleteWorkout);
  const restoreWorkout = useStore((s) => s.restoreWorkout);
  const loadSampleData = useStore((s) => s.loadSampleData);

  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [recentlyDeleted, setRecentlyDeleted] = useState<WorkoutSession | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const exMap = useMemo(() => new Map(getAllExercises().map((e) => [e.id, e])), [getAllExercises]);

  const trainedDateSet = useMemo(() => {
    const set = new Set<string>();
    for (const w of workouts) {
      if (w.finishedAt) set.add(formatDateKey(w.finishedAt));
    }
    return set;
  }, [workouts]);

  const monthDays = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (first.getDay() + 6) % 7;
    const cells: ({ day: number; key: string } | null)[] = Array(startOffset).fill(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, key });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const todayKey = formatDateKey(Date.now());

  const visibleWorkouts = useMemo(() => {
    const sorted = [...workouts]
      .filter((w) => w.finishedAt)
      .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0));
    if (!selectedDateKey) return sorted;
    return sorted.filter((w) => formatDateKey(w.finishedAt!) === selectedDateKey);
  }, [workouts, selectedDateKey]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleConfirmDelete = (workoutId: string) => {
    const deleted = deleteWorkout(workoutId);
    setConfirmDeleteId(null);
    if (deleted) {
      setRecentlyDeleted(deleted);
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      undoTimerRef.current = setTimeout(() => setRecentlyDeleted(null), 8000);
    }
  };

  const handleUndoDelete = () => {
    if (!recentlyDeleted) return;
    restoreWorkout(recentlyDeleted);
    setRecentlyDeleted(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">History</h1>
          <p className="page-subtitle">
            {workouts.length} logged {workouts.length === 1 ? 'session' : 'sessions'}
          </p>
        </div>
        {selectedDateKey && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedDateKey(null)}>
            Show All
          </button>
        )}
      </header>

      {/* Undo Delete Banner */}
      {recentlyDeleted && (
        <div
          className="card-compact"
          style={{
            marginBottom: 14,
            background: '#0b1324',
            borderColor: 'hsla(221, 96%, 60%, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>
            Deleted <strong>{recentlyDeleted.name}</strong>
          </span>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleUndoDelete}>
            <RotateCcw size={13} /> Undo
          </button>
        </div>
      )}

      {/* Interactive Calendar */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <button type="button" className="btn-icon" onClick={() => shiftMonth(-1)} aria-label="Previous month">
            <ChevronLeft size={18} />
          </button>
          <span style={{ fontWeight: 700, fontSize: 15 }}>{monthLabel}</span>
          <button type="button" className="btn-icon" onClick={() => shiftMonth(1)} aria-label="Next month">
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="calendar-grid" style={{ marginBottom: 6 }}>
          {WEEKDAYS.map((wd, i) => (
            <div key={i} style={{ textAlign: 'center', fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>
              {wd}
            </div>
          ))}
        </div>

        <div className="calendar-grid">
          {monthDays.map((cell, i) => {
            if (!cell) return <div key={`empty_${i}`} />;
            const isTrained = trainedDateSet.has(cell.key);
            const isSelected = selectedDateKey === cell.key;
            const isToday = cell.key === todayKey;

            return (
              <button
                key={cell.key}
                type="button"
                className={`cal-day ${isTrained ? 'trained' : ''} ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                onClick={() => setSelectedDateKey(isSelected ? null : cell.key)}
              >
                {cell.day}
                {isTrained && !isSelected && (
                  <span
                    style={{
                      width: 4,
                      height: 4,
                      borderRadius: '50%',
                      background: 'var(--cobalt-bright)',
                      position: 'absolute',
                      bottom: 4,
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Session List */}
      <div className="section-label">
        <span>{selectedDateKey ? `Workouts on ${selectedDateKey}` : 'Recent Sessions'}</span>
        <span className="mono">{visibleWorkouts.length}</span>
      </div>

      {visibleWorkouts.length === 0 ? (
        <div className="card empty-state">
          <p style={{ margin: '0 0 12px', fontSize: 13.5 }}>
            {selectedDateKey
              ? 'No workout logged on this date.'
              : 'Your completed workouts will appear here with full set-by-set logs.'}
          </p>
          {workouts.length === 0 && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadSampleData}>
              Load Sample History
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {visibleWorkouts.map((w) => {
            const isOpen = expandedId === w.id;
            const dateLabel = new Date(w.finishedAt ?? w.startedAt).toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            });
            const mins = Math.max(1, Math.round(w.durationSec / 60));

            return (
              <div key={w.id} className="card" style={{ padding: 14 }}>
                <button
                  type="button"
                  style={{ width: '100%', textAlign: 'left' }}
                  onClick={() => {
                    setExpandedId(isOpen ? null : w.id);
                    setConfirmDeleteId(null);
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 15.5, color: 'var(--text-primary)' }}>{w.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span>{dateLabel}</span>
                        {w.gymName && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: 'var(--cobalt-bright)' }}>
                            <MapPin size={11} /> {w.gymName}
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      {w.prCount > 0 && (
                        <span className="chip chip-amber mono" style={{ padding: '2px 8px', fontSize: 11 }}>
                          <Trophy size={11} /> {w.prCount} {w.prCount === 1 ? 'PR' : 'PRs'}
                        </span>
                      )}
                      <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center' }}>
                        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 10, fontSize: 12, color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                    <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={13} color="var(--cobalt-bright)" /> {mins}m
                    </span>
                    <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Dumbbell size={13} color="var(--emerald)" /> {w.totalVolume.toLocaleString()} {w.unit}
                    </span>
                    <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Layers size={13} color="var(--text-muted)" /> {w.completedSets} {w.completedSets === 1 ? 'set' : 'sets'}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                    {w.notes && (
                      <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                        "{w.notes}"
                      </p>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {w.exercises.map((ex) => {
                        const meta = exMap.get(ex.exerciseId);
                        const isDuration = meta?.trackingType === 'duration';
                        const isBw = meta?.trackingType === 'bodyweight_reps';
                        return (
                          <div key={ex.id}>
                            <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--cobalt-bright)', marginBottom: 4 }}>
                              {meta?.name ?? ex.exerciseId}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                              {ex.sets.map((s, idx) => (
                                <div
                                  key={s.id}
                                  className="mono"
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    fontSize: 12.5,
                                    color: 'var(--text-secondary)',
                                    padding: '4px 8px',
                                    borderRadius: 7,
                                    background: 'var(--bg-input)',
                                  }}
                                >
                                  <span>
                                    {SET_TYPE_META[s.type].badge || idx + 1}.{' '}
                                    <strong style={{ color: 'var(--text-primary)' }}>
                                      {isDuration
                                        ? `${s.reps ?? s.durationSec ?? 0}s hold`
                                        : isBw && (!s.weight || s.weight === 0)
                                          ? `BW × ${s.reps ?? 0}`
                                          : `${isBw ? '+' : ''}${s.weight ?? 0} ${w.unit} × ${s.reps ?? 0}`}
                                    </strong>
                                    {s.type === 'normal' && !isDuration && s.rir !== null && s.rir !== undefined
                                      ? ` · ${s.rir} RIR`
                                      : ''}
                                  </span>
                                  {(s.isPrWeight || s.isPr1RM) && (
                                    <span style={{ color: 'var(--amber)', fontSize: 10.5, fontWeight: 700 }}>
                                      ★ PR
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'flex-end' }}>
                      {confirmDeleteId === w.id ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-soft btn-sm"
                            onClick={() => handleConfirmDelete(w.id)}
                          >
                            <Trash2 size={13} /> Confirm Delete
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-sm"
                          onClick={() => setConfirmDeleteId(w.id)}
                        >
                          <Trash2 size={13} /> Delete Session
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
