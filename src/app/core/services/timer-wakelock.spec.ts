import { TestBed } from '@angular/core/testing';
import { Preferences } from '@capacitor/preferences';
import cocktailsJson from '../../../assets/data/cocktails.json';
import { Cocktail } from '../models/cocktail';
import { PreparationTimerService } from './preparation-timer.service';
import { ScreenWakeLockService } from './screen-wake-lock.service';
import { SettingsService } from './settings.service';

const cocktails = cocktailsJson as Cocktail[];
const daiquiri = cocktails.find((cocktail) => cocktail.id === 'daiquiri') as Cocktail;
const mojito = cocktails.find((cocktail) => cocktail.id === 'mojito') as Cocktail;

describe('the timer keeps the screen awake', () => {
  let request: ReturnType<typeof vi.fn>;
  let release: ReturnType<typeof vi.fn>;
  let timer: PreparationTimerService;
  let settings: SettingsService;

  beforeEach(async () => {
    await Preferences.clear();
    vi.useFakeTimers();
    request = vi.fn().mockResolvedValue(undefined);
    release = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [{ provide: ScreenWakeLockService, useValue: { request, release } }],
    });
    settings = TestBed.inject(SettingsService);
    await settings.ready;
    timer = TestBed.inject(PreparationTimerService);
  });

  afterEach(() => {
    timer.cancel();
    vi.useRealTimers();
  });

  it('asks for the lock when a timer starts and lets go of it when the time is up', () => {
    timer.start(daiquiri);
    expect(request).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(15_000);

    expect(timer.remainingSeconds()).toBe(0);
    expect(release).toHaveBeenCalled();
  });

  it('lets go of the lock when the timer is cancelled', () => {
    timer.start(daiquiri);
    release.mockClear();

    timer.cancel();

    expect(release).toHaveBeenCalledTimes(1);
  });

  it('does not ask for the lock when the setting is off', async () => {
    await settings.update({ keepAwake: false });

    timer.start(daiquiri);

    expect(request).not.toHaveBeenCalled();
  });

  it('does not ask for the lock for a cocktail without a timer', () => {
    timer.start(mojito);

    expect(request).not.toHaveBeenCalled();
  });
});

describe('ScreenWakeLockService race', () => {
  it('lets go of a lock that was granted after the timer had already ended', async () => {
    const sentinel = { release: vi.fn().mockResolvedValue(undefined), addEventListener: vi.fn() };
    let grant: (value: unknown) => void = () => undefined;
    const pending = new Promise((resolve) => (grant = resolve));
    Object.defineProperty(navigator, 'wakeLock', { value: { request: () => pending }, configurable: true });
    const service = TestBed.inject(ScreenWakeLockService);

    const requested = service.request();
    await service.release();
    grant(sentinel);
    await requested;

    expect(sentinel.release).toHaveBeenCalledTimes(1);
    delete (navigator as unknown as Record<string, unknown>)['wakeLock'];
  });
});
