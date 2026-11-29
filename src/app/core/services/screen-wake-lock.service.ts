import { Service } from '@angular/core';

/**
 * Keeps the screen on while the preparation timer runs (the phone would dim and lock the screen
 * while the user shakes the drink). It uses the Screen Wake Lock API where the browser has it and does
 * nothing elsewhere, so there is no error on a device without it.
 */
@Service()
export class ScreenWakeLockService {
  private sentinel: WakeLockSentinel | undefined;
  /** False when release() was called while the lock was still being requested. */
  private wanted = false;

  async request(): Promise<void> {
    this.wanted = true;
    if (this.sentinel !== undefined || !('wakeLock' in navigator)) {
      return;
    }
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      if (!this.wanted) {
        // The timer ended while the lock was being granted.
        await sentinel.release().catch(() => undefined);
        return;
      }
      this.sentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (this.sentinel === sentinel) {
          this.sentinel = undefined;
        }
      });
    } catch {
      // Refused (for example a low battery or a hidden page). The timer works without it.
      this.sentinel = undefined;
    }
  }

  async release(): Promise<void> {
    this.wanted = false;
    const sentinel = this.sentinel;
    this.sentinel = undefined;
    try {
      await sentinel?.release();
    } catch {
      // Already released.
    }
  }
}
