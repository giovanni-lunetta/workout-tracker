import { useEffect } from 'react';
import { playRestCompleteChime } from '../adapters/sound';
import { useStore } from '../store/useStore';

/** If the app was suspended (phone locked) well past the end of rest, a chime on return is just noise. */
const LATE_ALERT_GRACE_MS = 60_000;

/**
 * Ends the rest timer and plays the chime when rest is over.
 * Mounted once at the app root so it keeps working while the workout screen is minimized.
 */
export function useRestTimerAlarm() {
  const active = useStore((s) => s.restTimer.active);
  const endsAt = useStore((s) => s.restTimer.endsAt);
  const soundEnabled = useStore((s) => s.settings.soundEnabled);
  const stopRestTimer = useStore((s) => s.stopRestTimer);

  useEffect(() => {
    if (!active) return;
    let fired = false;

    const check = () => {
      if (fired) return;
      const lateMs = Date.now() - endsAt;
      if (lateMs < 0) return;
      fired = true;
      if (lateMs <= LATE_ALERT_GRACE_MS) playRestCompleteChime(soundEnabled);
      stopRestTimer();
    };

    check();
    const id = window.setInterval(check, 250);
    // Timers are throttled in the background; check again the moment the app is visible
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', check);
    };
  }, [active, endsAt, soundEnabled, stopRestTimer]);
}
