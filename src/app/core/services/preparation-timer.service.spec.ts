import { TestBed } from '@angular/core/testing';
import { Haptics } from '@capacitor/haptics';
import type { Mock } from 'vitest';
import { Cocktail } from '../models/cocktail';
import { PreparationTimerService } from './preparation-timer.service';

function cocktail(id: string, method: Cocktail['method'], preparationTimeSeconds?: number): Cocktail {
  return { id, name: id, image: '', method, ingredients: [], instructions: [], preparationTimeSeconds };
}

describe('PreparationTimerService (features 5.1, 5.2)', () => {
  let timer: PreparationTimerService;
  // The real web implementation of Haptics calls navigator.vibrate, so that is what the tests watch.
  let vibrate: Mock;

  /** Moves the fake clock and lets the pending promises (the haptics call) finish. */
  const tick = async (ms: number): Promise<void> => {
    await vi.advanceTimersByTimeAsync(ms);
  };

  beforeEach(async () => {
    vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true, writable: true });
    // The plugin loads its web implementation lazily, so load it before the clock is faked.
    await Haptics.vibrate();
    vibrate.mockClear();
    vi.useFakeTimers();
    timer = TestBed.inject(PreparationTimerService);
  });

  afterEach(() => {
    timer.cancel();
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, 'vibrate');
  });

  it('has no timer running at the start', () => {
    expect(timer.remainingSeconds()).toBeUndefined();
    expect(timer.cocktailId()).toBeUndefined();
  });

  it('starts with the default duration of the method', () => {
    timer.start(cocktail('shaken', 'shake'));

    expect(timer.remainingSeconds()).toBe(15);
    expect(timer.cocktailId()).toBe('shaken');
  });

  it('starts with the duration of the recipe when it sets one', () => {
    timer.start(cocktail('stirred', 'stir', 12));

    expect(timer.remainingSeconds()).toBe(12);
  });

  it('does nothing for a cocktail without a timer', () => {
    timer.start(cocktail('built', 'build'));

    expect(timer.remainingSeconds()).toBeUndefined();
    expect(timer.cocktailId()).toBeUndefined();
  });

  it('counts down one second at a time', async () => {
    timer.start(cocktail('shaken', 'shake'));

    await tick(1000);
    expect(timer.remainingSeconds()).toBe(14);

    await tick(4000);
    expect(timer.remainingSeconds()).toBe(10);
  });

  it('stays at zero and vibrates once when the time is up', async () => {
    timer.start(cocktail('shaken', 'shake'));

    await tick(14_000);
    expect(timer.remainingSeconds()).toBe(1);
    expect(vibrate).not.toHaveBeenCalled();

    await tick(1000);
    expect(timer.remainingSeconds()).toBe(0);
    expect(vibrate).toHaveBeenCalledTimes(1);

    await tick(10_000);
    expect(timer.remainingSeconds()).toBe(0);
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it('shows the end and does not crash when the browser has no vibration (iPhone, desktop)', async () => {
    Reflect.deleteProperty(navigator, 'vibrate');
    timer.start(cocktail('shaken', 'shake'));

    await tick(15_000);

    expect(timer.remainingSeconds()).toBe(0);
  });

  it('shows the end and does not crash when vibrating fails', async () => {
    vibrate.mockImplementation(() => {
      throw new Error('not allowed');
    });
    timer.start(cocktail('shaken', 'shake'));

    await tick(15_000);

    expect(timer.remainingSeconds()).toBe(0);
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it('can be cancelled, and then never vibrates', async () => {
    timer.start(cocktail('shaken', 'shake'));
    await tick(5000);

    timer.cancel();
    await tick(60_000);

    expect(timer.remainingSeconds()).toBeUndefined();
    expect(timer.cocktailId()).toBeUndefined();
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('clears the end state when cancelled after the time is up', async () => {
    timer.start(cocktail('shaken', 'shake'));
    await tick(15_000);

    timer.cancel();

    expect(timer.remainingSeconds()).toBeUndefined();
  });

  it('can be restarted while running, from the full duration, with one countdown only', async () => {
    const shaken = cocktail('shaken', 'shake');
    timer.start(shaken);
    await tick(10_000);

    timer.start(shaken);
    expect(timer.remainingSeconds()).toBe(15);

    await tick(1000);
    expect(timer.remainingSeconds()).toBe(14);
    await tick(14_000);
    expect(timer.remainingSeconds()).toBe(0);
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it('can be started again after the time is up', async () => {
    const shaken = cocktail('shaken', 'shake');
    timer.start(shaken);
    await tick(15_000);

    timer.start(shaken);

    expect(timer.remainingSeconds()).toBe(15);
    await tick(15_000);
    expect(vibrate).toHaveBeenCalledTimes(2);
  });

  it('replaces the timer of another cocktail and does not vibrate for the old one', async () => {
    timer.start(cocktail('shaken', 'shake'));
    await tick(10_000);

    timer.start(cocktail('stirred', 'stir'));
    expect(timer.cocktailId()).toBe('stirred');
    expect(timer.remainingSeconds()).toBe(30);

    await tick(5000);
    expect(vibrate).not.toHaveBeenCalled();
    expect(timer.remainingSeconds()).toBe(25);
  });

  it('keeps the time correct when the browser delays its ticks', async () => {
    timer.start(cocktail('shaken', 'shake'));

    vi.setSystemTime(Date.now() + 7000);
    await tick(250);

    expect(timer.remainingSeconds()).toBe(8);
  });
});
