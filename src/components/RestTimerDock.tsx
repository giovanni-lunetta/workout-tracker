import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Timer, X } from 'lucide-react';
import { playRestCompleteChime } from '../adapters/sound';
import { useStore } from '../store/useStore';

function formatCountdown(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function RestTimerDock() {
  const restTimer = useStore((s) => s.restTimer);
  const adjustRestTimer = useStore((s) => s.adjustRestTimer);
  const stopRestTimer = useStore((s) => s.stopRestTimer);
  const soundEnabled = useStore((s) => s.settings.soundEnabled);

  const [now, setNow] = useState(() => Date.now());
  const chimedForEndsAt = useRef<number>(0);

  useEffect(() => {
    if (!restTimer.active) return;
    setNow(Date.now());
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= restTimer.endsAt && chimedForEndsAt.current !== restTimer.endsAt) {
        chimedForEndsAt.current = restTimer.endsAt;
        playRestCompleteChime(soundEnabled);
        stopRestTimer();
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [restTimer.active, restTimer.endsAt, soundEnabled, stopRestTimer]);

  if (!restTimer.active) return null;

  const remainingMs = Math.max(0, restTimer.endsAt - now);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const progressPct = Math.min(100, Math.max(0, (remainingMs / (restTimer.totalSeconds * 1000)) * 100));

  return (
    <div className="rest-dock" role="timer" aria-live="polite">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'var(--cobalt-dim)',
              color: 'var(--cobalt-bright)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Timer size={18} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Rest Timer{restTimer.exerciseName ? ` · ${restTimer.exerciseName}` : ''}
            </div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.15 }}>
              {formatCountdown(remainingSec)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm mono"
            style={{ padding: '0 9px' }}
            onClick={() => adjustRestTimer(-15)}
            aria-label="Subtract 15 seconds"
          >
            <Minus size={13} />
            15s
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm mono"
            style={{ padding: '0 9px' }}
            onClick={() => adjustRestTimer(15)}
            aria-label="Add 15 seconds"
          >
            <Plus size={13} />
            15s
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ padding: '0 10px' }}
            onClick={stopRestTimer}
            aria-label="Skip rest timer"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="rest-progress-track">
        <div className="rest-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>
    </div>
  );
}
