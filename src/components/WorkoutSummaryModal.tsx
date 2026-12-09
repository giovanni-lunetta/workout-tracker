import { CheckCircle2, Clock, Dumbbell, Flame, Trophy } from 'lucide-react';
import type { WorkoutSession } from '../core/types';
import { useStore } from '../store/useStore';

interface WorkoutSummaryModalProps {
  session: WorkoutSession;
  onClose: () => void;
}

export function WorkoutSummaryModal({ session, onClose }: WorkoutSummaryModalProps) {
  const getAllExercises = useStore((s) => s.getAllExercises);
  const exMap = new Map(getAllExercises().map((e) => [e.id, e]));

  const mins = Math.max(1, Math.round(session.durationSec / 60));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body" style={{ paddingTop: 24 }}>
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <div
              style={{
                width: 58,
                height: 58,
                borderRadius: 18,
                background: session.prCount > 0 ? 'var(--amber-dim)' : 'var(--emerald-dim)',
                color: session.prCount > 0 ? 'var(--amber)' : 'var(--emerald)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}
            >
              {session.prCount > 0 ? <Trophy size={30} /> : <CheckCircle2 size={30} />}
            </div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>
              Session Complete
            </h2>
            <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
              {session.name}
            </p>
          </div>

          <div className="stat-grid" style={{ marginBottom: 16 }}>
            <div className="stat-tile" style={{ textAlign: 'center' }}>
              <Clock size={16} color="var(--cobalt-bright)" style={{ marginBottom: 4 }} />
              <div className="stat-value">{mins}m</div>
              <div className="stat-label">Duration</div>
            </div>
            <div className="stat-tile" style={{ textAlign: 'center' }}>
              <Dumbbell size={16} color="var(--emerald)" style={{ marginBottom: 4 }} />
              <div className="stat-value">
                {session.totalVolume >= 1000
                  ? `${(session.totalVolume / 1000).toFixed(1)}k`
                  : session.totalVolume}
              </div>
              <div className="stat-label">Vol ({session.unit})</div>
            </div>
            <div className="stat-tile" style={{ textAlign: 'center' }}>
              {session.prCount > 0 ? (
                <Trophy size={16} color="var(--amber)" style={{ marginBottom: 4 }} />
              ) : (
                <Flame size={16} color="var(--cyan)" style={{ marginBottom: 4 }} />
              )}
              <div className="stat-value">{session.prCount > 0 ? session.prCount : session.completedSets}</div>
              <div className="stat-label">{session.prCount > 0 ? 'New PRs' : 'Sets Logged'}</div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
            {session.exercises.map((ex) => {
              const meta = exMap.get(ex.exerciseId);
              const bestSet = ex.sets.reduce((best, s) => {
                const score = (s.weight ?? 0) * (s.reps ?? 0);
                const bestScore = (best?.weight ?? 0) * (best?.reps ?? 0);
                return score >= bestScore ? s : best;
              }, ex.sets[0]);
              const hasPr = ex.sets.some((s) => s.isPrWeight || s.isPr1RM);

              return (
                <div
                  key={ex.id}
                  className="card-compact"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {meta?.name ?? ex.exerciseId}
                      </span>
                      {hasPr && <span className="chip chip-amber" style={{ padding: '1px 6px', fontSize: 10 }}>PR</span>}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {ex.sets.length} sets logged
                    </div>
                  </div>
                  {bestSet && (
                    <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--cobalt-bright)', flexShrink: 0 }}>
                      {bestSet.weight ?? 0} {session.unit} × {bestSet.reps ?? 0}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button type="button" className="btn btn-primary btn-block" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
