import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Timer } from 'lucide-react';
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
      {/* Row 1: Label & Exercise Name + Subtle Skip Button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
          <Timer size={14} color="var(--cobalt-bright)" style={{ flexShrink: 0 }} />
          <div
            style={{
              fontSize: 12,
              color: 'var(--text-secondary)',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {restTimer.exerciseName ? `Rest · ${restTimer.exerciseName}` : 'Rest Timer'}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          style={{ minHeight: 28, padding: '0 10px', fontSize: 11.5, color: 'var(--text-secondary)' }}
          onClick={stopRestTimer}
          aria-label="Skip rest timer"
        >
          Skip
        </button>
      </div>

      {/* Row 2: Large Countdown + Quick Adjust Pills */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div className="mono" style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
          {formatCountdown(remainingSec)}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm mono"
            style={{ minHeight: 32, padding: '0 10px' }}
            onClick={() => adjustRestTimer(-15)}
            aria-label="Subtract 15 seconds"
          >
            <Minus size={13} />
            15s
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm mono"
            style={{ minHeight: 32, padding: '0 10px' }}
            onClick={() => adjustRestTimer(15)}
            aria-label="Add 15 seconds"
          >
            <Plus size={13} />
            15s
          </button>
        </div>
      </div>

      <div className="rest-progress-track">
        <div className="rest-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>
    </div>
  );
}
