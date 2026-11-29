import { TestBed } from '@angular/core/testing';
import ingredientsJson from '../../../assets/data/ingredients.json';
import cocktailsJson from '../../../assets/data/cocktails.json';
import { Cocktail } from '../models/cocktail';
import { Ingredient } from '../models/ingredient';
import { matchCocktail } from './cocktail-matcher';
import { BAR_PRESETS } from './bar-presets';
import { ScreenWakeLockService } from './screen-wake-lock.service';
import { ShareService } from './share.service';

describe('BAR_PRESETS', () => {
  const ingredients = ingredientsJson as Ingredient[];
  const cocktails = cocktailsJson as Cocktail[];
  const stapleIds = new Set(ingredients.filter((ingredient) => ingredient.staple).map((ingredient) => ingredient.id));

  it('only names ingredients that exist, once, and never a staple', () => {
    for (const preset of BAR_PRESETS) {
      expect(new Set(preset.ingredientIds).size, preset.id).toBe(preset.ingredientIds.length);
      for (const id of preset.ingredientIds) {
        const ingredient = ingredients.find((candidate) => candidate.id === id);
        expect(ingredient, `${preset.id}: ${id}`).toBeDefined();
        expect(ingredient?.staple, `${preset.id}: ${id}`).toBeFalsy();
      }
    }
  });

  it('has unique ids and names', () => {
    expect(new Set(BAR_PRESETS.map((preset) => preset.id)).size).toBe(BAR_PRESETS.length);
    expect(new Set(BAR_PRESETS.map((preset) => preset.name)).size).toBe(BAR_PRESETS.length);
  });

  it('lets the user make several cocktails right away', () => {
    for (const preset of BAR_PRESETS) {
      const available = new Set(preset.ingredientIds);
      const canMake = cocktails.filter((cocktail) => matchCocktail(cocktail, available, stapleIds).status === 'can-make');
      expect(canMake.length, preset.id).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('ShareService', () => {
  const original = {
    share: Object.getOwnPropertyDescriptor(navigator, 'share'),
    clipboard: Object.getOwnPropertyDescriptor(navigator, 'clipboard'),
  };

  function setNavigator(share: unknown, writeText: unknown): void {
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  }

  afterEach(() => {
    for (const [key, descriptor] of Object.entries(original)) {
      if (descriptor) {
        Object.defineProperty(navigator, key, descriptor);
      } else {
        delete (navigator as unknown as Record<string, unknown>)[key];
      }
    }
  });

  it('uses the share sheet when there is one', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn();
    setNavigator(share, writeText);

    const result = await TestBed.inject(ShareService).shareText('Negroni', 'recipe');

    expect(result).toBe('shared');
    expect(share).toHaveBeenCalledWith({ title: 'Negroni', text: 'recipe' });
    expect(writeText).not.toHaveBeenCalled();
  });

  it('says cancelled when the user closes the share sheet, and does not copy', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('closed', 'AbortError'));
    const writeText = vi.fn();
    setNavigator(share, writeText);

    expect(await TestBed.inject(ShareService).shareText('x', 'y')).toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copies to the clipboard without a share sheet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setNavigator(undefined, writeText);

    expect(await TestBed.inject(ShareService).shareText('x', 'the text')).toBe('copied');
    expect(writeText).toHaveBeenCalledWith('the text');
  });

  it('copies to the clipboard when the share sheet fails', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setNavigator(vi.fn().mockRejectedValue(new Error('blocked')), writeText);

    expect(await TestBed.inject(ShareService).shareText('x', 'the text')).toBe('copied');
  });

  it('says failed when nothing works', async () => {
    setNavigator(undefined, vi.fn().mockRejectedValue(new Error('denied')));

    expect(await TestBed.inject(ShareService).shareText('x', 'y')).toBe('failed');
  });
});

describe('ScreenWakeLockService', () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'wakeLock');

  afterEach(() => {
    if (original) {
      Object.defineProperty(navigator, 'wakeLock', original);
    } else {
      delete (navigator as unknown as Record<string, unknown>)['wakeLock'];
    }
  });

  function fakeLock() {
    const sentinel = { release: vi.fn().mockResolvedValue(undefined), addEventListener: vi.fn() };
    const request = vi.fn().mockResolvedValue(sentinel);
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
    return { sentinel, request };
  }

  it('asks for a screen lock once and releases it', async () => {
    const { sentinel, request } = fakeLock();
    const service = TestBed.inject(ScreenWakeLockService);

    await service.request();
    await service.request();
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith('screen');

    await service.release();
    expect(sentinel.release).toHaveBeenCalledTimes(1);

    await service.request();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('does nothing and does not fail without the API', async () => {
    delete (navigator as unknown as Record<string, unknown>)['wakeLock'];
    const service = TestBed.inject(ScreenWakeLockService);

    await expect(service.request()).resolves.toBeUndefined();
    await expect(service.release()).resolves.toBeUndefined();
  });

  it('does not fail when the lock is refused or cannot be released', async () => {
    const refused = vi.fn().mockRejectedValue(new Error('refused'));
    Object.defineProperty(navigator, 'wakeLock', { value: { request: refused }, configurable: true });
    const service = TestBed.inject(ScreenWakeLockService);

    await expect(service.request()).resolves.toBeUndefined();

    const sentinel = { release: vi.fn().mockRejectedValue(new Error('gone')), addEventListener: vi.fn() };
    Object.defineProperty(navigator, 'wakeLock', {
      value: { request: vi.fn().mockResolvedValue(sentinel) },
      configurable: true,
    });
    await service.request();
    await expect(service.release()).resolves.toBeUndefined();
  });
});
