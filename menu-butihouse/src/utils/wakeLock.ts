// Screen Wake Lock API to prevent phone screen from sleeping during restaurant shifts

let wakeLockSentinel: any = null;

export async function requestScreenWakeLock(): Promise<boolean> {
  if (typeof window === 'undefined' || !('wakeLock' in navigator)) {
    return false;
  }

  try {
    const nav = navigator as unknown as { wakeLock?: { request: (type: string) => Promise<any> } };
    if (nav.wakeLock) {
      wakeLockSentinel = await nav.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', () => {
        wakeLockSentinel = null;
      });
      return true;
    }
    return false;
  } catch (err) {
    console.warn('Wake Lock request notice:', err);
    return false;
  }
}

export async function releaseScreenWakeLock(): Promise<void> {
  if (wakeLockSentinel) {
    try {
      await wakeLockSentinel.release();
      wakeLockSentinel = null;
    } catch {
      // Ignore
    }
  }
}

export function isWakeLockActive(): boolean {
  return wakeLockSentinel !== null;
}
