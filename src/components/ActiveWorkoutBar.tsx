import { useEffect, useState } from 'react';
import { ChevronUp, Timer } from 'lucide-react';
import { useStore } from '../store/useStore';

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function ActiveWorkoutBar() {
  const activeWorkout = useStore((s) => s.activeWorkout);
  const showActiveWorkoutScreen = useStore((s) => s.showActiveWorkoutScreen);
  const setShowActiveWorkoutScreen = useStore((s) => s.setShowActiveWorkoutScreen);
  const restTimer = useStore((s) => s.restTimer);

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!activeWorkout || showActiveWorkoutScreen) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeWorkout, showActiveWorkoutScreen]);

  if (!activeWorkout || showActiveWorkoutScreen) return null;

  const elapsedSec = Math.max(0, Math.floor((now - activeWorkout.startedAt) / 1000));
  const restLeft = restTimer.active ? Math.max(0, Math.ceil((restTimer.endsAt - now) / 1000)) : 0;

  return (
    <button
      id="resume-active-workout-bar"
      type="button"
      className="active-workout-bar"
      onClick={() => setShowActiveWorkoutScreen(true)}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {activeWorkout.name}
        </div>
        <div style={{ fontSize: 12, color: 'var(--cobalt-bright)', display: 'flex', alignItems: 'center', gap: 10, marginTop: 2 }}>
          <span className="mono">{formatClock(elapsedSec)}</span>
          <span>·</span>
          <span>{activeWorkout.completedSets} sets logged</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {restTimer.active && restLeft > 0 && (
          <span className="chip chip-cobalt mono" style={{ padding: '4px 9px' }}>
            <Timer size={12} />
            {formatClock(restLeft)}
          </span>
        )}
        <ChevronUp size={18} color="var(--cobalt-bright)" />
      </div>
    </button>
  );
}
