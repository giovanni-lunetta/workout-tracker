interface WakeLockSentinelLike {
  released: boolean;
  release(): Promise<void>;
}

let sentinel: WakeLockSentinelLike | null = null;

export async function setScreenWakeLock(enable: boolean): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
    return false;
  }

  try {
    if (enable) {
      if (sentinel && !sentinel.released) return true;
      const wl = (navigator as unknown as { wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinelLike> } }).wakeLock;
      sentinel = await wl.request('screen');
      return true;
    } else if (sentinel) {
      await sentinel.release();
      sentinel = null;
      return false;
    }
  } catch {
    return false;
  }
  return false;
}
