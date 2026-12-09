import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Dumbbell, Trash2, Trophy } from 'lucide-react';
import { formatDateKey } from '../core/analytics';
import { SET_TYPE_META } from '../core/types';
import { useStore } from '../store/useStore';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function HistoryPage() {
  const workouts = useStore((s) => s.workouts);
  const getAllExercises = useStore((s) => s.getAllExercises);
  const deleteWorkout = useStore((s) => s.deleteWorkout);
  const loadSampleData = useStore((s) => s.loadSampleData);

  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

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
    const startOffset = (first.getDay() + 6) % 7; // Monday = 0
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

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">History</h1>
          <p className="page-subtitle">{workouts.length} logged sessions</p>
        </div>
        {selectedDateKey && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedDateKey(null)}>
            Show All
          </button>
        )}
      </header>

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
                  onClick={() => setExpandedId(isOpen ? null : w.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 15.5, color: 'var(--text-primary)' }}>{w.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{dateLabel}</div>
                    </div>
                    {w.prCount > 0 && (
                      <span className="chip chip-amber mono" style={{ padding: '2px 8px', fontSize: 11 }}>
                        <Trophy size={11} /> {w.prCount} PR
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 14, marginTop: 10, fontSize: 12, color: 'var(--text-secondary)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={13} color="var(--cobalt-bright)" /> {mins}m
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }} className="mono">
                      <Dumbbell size={13} color="var(--emerald)" /> {w.totalVolume.toLocaleString()} {w.unit}
                    </span>
                    <span className="mono">{w.completedSets} sets</span>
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
                                    padding: '3px 6px',
                                    borderRadius: 6,
                                    background: 'var(--bg-input)',
                                  }}
                                >
                                  <span>
                                    {SET_TYPE_META[s.type].badge || idx + 1}.{' '}
                                    <strong style={{ color: 'var(--text-primary)' }}>
                                      {s.weight ?? 0} {w.unit} × {s.reps ?? 0}
                                    </strong>
                                    {s.rir !== null && s.rir !== undefined ? ` · ${s.rir} RIR` : ''}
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

                    <button
                      type="button"
                      className="btn btn-danger-soft btn-sm"
                      style={{ marginTop: 14 }}
                      onClick={() => deleteWorkout(w.id)}
                    >
                      <Trash2 size={13} /> Delete Session
                    </button>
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
