import { Service, inject, signal } from '@angular/core';
import { Haptics } from '@capacitor/haptics';
import { Cocktail } from '../models/cocktail';
import { timerDuration } from './preparation-timer';
import { ScreenWakeLockService } from './screen-wake-lock.service';
import { SettingsService } from './settings.service';

/** How often the remaining time is recalculated. Shorter than a second, so the display never lags. */
const TICK_MS = 250;

/**
 * The preparation timer (DESIGN.md, section 8). One timer runs at a time. The remaining
 * seconds count down to 0, and 0 means that the time is up: the timer stays at 0 until it is
 * cancelled or started again, so the screen can show the end (feature 5.2). It runs only
 * while the app is open (SPEC, decided questions).
 */
@Service()
export class PreparationTimerService {
  private readonly settings = inject(SettingsService);
  private readonly wakeLock = inject(ScreenWakeLockService);
  private readonly remaining = signal<number | undefined>(undefined);
  private readonly cocktail = signal<string | undefined>(undefined);
  private interval: ReturnType<typeof setInterval> | undefined;

  /** The remaining seconds, 0 when the time is up, or undefined when no timer is running. */
  readonly remainingSeconds = this.remaining.asReadonly();

  /** The cocktail the timer was started for, or undefined when no timer is running. */
  readonly cocktailId = this.cocktail.asReadonly();

  /** Starts the timer of a cocktail, replacing a running one. Does nothing for a cocktail without a timer. */
  start(cocktail: Cocktail): void {
    const seconds = timerDuration(cocktail);
    if (seconds === undefined) {
      return;
    }
    this.stopTicking();
    // The end time, not a counter, so a delayed tick (a busy or throttled browser) cannot make the timer late.
    const endsAt = Date.now() + seconds * 1000;
    this.cocktail.set(cocktail.id);
    this.remaining.set(seconds);
    this.interval = setInterval(() => this.tick(endsAt), TICK_MS);
    if (this.settings.settings().keepAwake) {
      void this.wakeLock.request();
    }
  }

  /** Stops the timer and clears its state, also the end state. */
  cancel(): void {
    this.stopTicking();
    this.remaining.set(undefined);
    this.cocktail.set(undefined);
  }

  private tick(endsAt: number): void {
    const seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
    this.remaining.set(seconds);
    if (seconds === 0) {
      this.stopTicking();
      void this.vibrate();
    }
  }

  private stopTicking(): void {
    clearInterval(this.interval);
    this.interval = undefined;
    void this.wakeLock.release();
  }

  /** The web has no haptics on every device (not on iPhone), and the end is shown on screen anyway, so a failure is ignored. */
  private async vibrate(): Promise<void> {
    try {
      await Haptics.vibrate();
    } catch {
      // Nothing to do: the screen shows the end.
    }
  }
}
