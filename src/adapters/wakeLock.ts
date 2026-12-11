interface WakeLockSentinelLike {
  released: boolean;
  release(): Promise<void>;
}

let sentinel: WakeLockSentinelLike | null = null;
let wanted = false;
let listening = false;

function isSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}

async function acquire(): Promise<boolean> {
  if (sentinel && !sentinel.released) return true;
  try {
    const wl = (navigator as unknown as { wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinelLike> } }).wakeLock;
    sentinel = await wl.request('screen');
    // Released while we were waiting (e.g. the workout ended): let it go again
    if (!wanted) {
      await sentinel.release();
      sentinel = null;
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// The browser drops the wake lock whenever the page is hidden (app switch, lock screen).
// Ask for it again when the page comes back, as long as it is still wanted.
function handleVisibilityChange() {
  if (wanted && document.visibilityState === 'visible') {
    void acquire();
  }
}

export async function setScreenWakeLock(enable: boolean): Promise<boolean> {
  if (!isSupported()) return false;

  wanted = enable;
  if (!listening) {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    listening = true;
  }

  if (enable) return acquire();

  if (sentinel) {
    const current = sentinel;
    sentinel = null;
    try {
      await current.release();
    } catch {
      // already released
    }
  }
  return false;
}
