import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { BAR_PRESETS } from '../../core/services/bar-presets';
import { CocktailMatcherService } from '../../core/services/cocktail-matcher.service';
import { UserStateService } from '../../core/services/user-state.service';
import { DiscoverPage } from './discover.page';

describe('DiscoverPage extras (cocktail of the day, surprise, ready-made bars, buy next)', () => {
  let fixture: ComponentFixture<DiscoverPage>;
  let userState: UserStateService;
  let router: Router;

  const root = (): HTMLElement => fixture.nativeElement;
  const q = (testId: string): HTMLElement | null => root().querySelector(`[data-testid="${testId}"]`);
  const refresh = async (): Promise<void> => {
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const select = async (...ids: string[]): Promise<void> => {
    for (const id of ids) {
      await userState.toggleIngredient(id);
    }
    await refresh();
  };
  const namesIn = (testId: string): string[] =>
    Array.from(q(testId)?.querySelectorAll('[data-testid="name"]') ?? []).map((element) => element.textContent?.trim() ?? '');

  beforeEach(async () => {
    await Preferences.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'settings', children: [] }, { path: 'cocktail/:id', children: [] }])],
    });
    userState = TestBed.inject(UserStateService);
    router = TestBed.inject(Router);
    await userState.ready;
    fixture = TestBed.createComponent(DiscoverPage);
    fixture.detectChanges();
  });

  describe('cocktail of the day', () => {
    it('is shown even before any ingredient is selected', () => {
      expect(q('of-the-day')).not.toBeNull();
      expect(namesIn('of-the-day')).toHaveLength(1);
    });

    it('is a cocktail the user can make, when there is one', async () => {
      await select('gin', 'campari', 'sweet-vermouth');
      const canMake = TestBed.inject(CocktailMatcherService)
        .canMake()
        .map((match) => match.cocktail.name);

      expect(canMake.length).toBeGreaterThan(0);
      expect(canMake).toContain(namesIn('of-the-day')[0]);
    });

    it('stays the same when the page is shown again on the same day', async () => {
      const first = namesIn('of-the-day')[0];
      fixture.destroy();
      fixture = TestBed.createComponent(DiscoverPage);
      fixture.detectChanges();

      expect(namesIn('of-the-day')[0]).toBe(first);
    });
  });

  describe('surprise me', () => {
    it('opens the detail of a cocktail', async () => {
      const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

      q('surprise')?.click();

      expect(navigate).toHaveBeenCalledTimes(1);
      const [commands] = navigate.mock.calls[0];
      expect((commands as string[])[0]).toBe('/cocktail');
      expect((commands as string[])[1]).toMatch(/^[a-z0-9-]+$/);
    });

    it('picks a cocktail that can be made when there is one', async () => {
      await select('gin', 'campari', 'sweet-vermouth');
      const canMakeIds = TestBed.inject(CocktailMatcherService)
        .canMake()
        .map((match) => match.cocktail.id);
      const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

      for (let attempt = 0; attempt < 10; attempt++) {
        q('surprise')?.click();
      }

      for (const [commands] of navigate.mock.calls) {
        expect(canMakeIds).toContain((commands as string[])[1]);
      }
    });
  });

  describe('settings', () => {
    it('has a button that opens the settings', async () => {
      q('settings-link')?.click();
      await fixture.whenStable();

      expect(router.url).toBe('/settings');
    });
  });

  describe('ready-made bars', () => {
    it('are offered when nothing is selected', () => {
      for (const preset of BAR_PRESETS) {
        expect(q(`preset-${preset.id}`), preset.id).not.toBeNull();
      }
    });

    it('mark their ingredients as available and show what can be made', async () => {
      q('preset-aperitivo')?.click();
      await refresh();

      const aperitivo = BAR_PRESETS.find((preset) => preset.id === 'aperitivo');
      expect(userState.availableIngredientIds().sort()).toEqual([...(aperitivo?.ingredientIds ?? [])].sort());
      expect(q('no-ingredients')).toBeNull();
      expect(namesIn('can-make')).toContain('Aperol Spritz');
    });

    it('are not offered once an ingredient is selected', async () => {
      await select('gin');

      expect(q('preset-starter')).toBeNull();
    });
  });

  describe('buy next', () => {
    it('is not shown before any ingredient is selected', () => {
      expect(q('buy-next')).toBeNull();
    });

    it('names the ingredient that unlocks cocktails, and which cocktails', async () => {
      await select('gin', 'campari');

      const suggestion = q('suggestion-sweet-vermouth');
      expect(suggestion).not.toBeNull();
      expect(suggestion?.textContent).toContain('Sweet vermouth');
      expect(suggestion?.textContent).toContain('unlocks 1 cocktail');
      expect(suggestion?.textContent).toContain('Negroni');
    });

    it('lists the ingredient with the most new cocktails first', async () => {
      await select('gin', 'lemon', 'simple-syrup');
      const items = Array.from(root().querySelectorAll('[data-testid^="suggestion-"]'));
      const counts = items.map((item) => Number(/unlocks (\d+)/.exec(item.textContent ?? '')?.[1] ?? 1));

      expect(items.length).toBeGreaterThan(1);
      expect(counts).toEqual([...counts].sort((a, b) => b - a));
      expect(items.length).toBeLessThanOrEqual(5);
    });

    it('"I have it" marks the ingredient as available and unlocks the cocktail', async () => {
      await select('gin', 'campari');

      q('have-sweet-vermouth')?.click();
      await refresh();

      expect(userState.availableIngredientIds()).toContain('sweet-vermouth');
      expect(q('suggestion-sweet-vermouth')).toBeNull();
      expect(namesIn('can-make')).toContain('Negroni');
    });

    it('the cart button puts the ingredient on the shopping list and takes it off again', async () => {
      await select('gin', 'campari');

      q('cart-sweet-vermouth')?.click();
      await refresh();
      expect(userState.shoppingListIds()).toEqual(['sweet-vermouth']);
      expect(q('cart-sweet-vermouth')?.getAttribute('aria-pressed')).toBe('true');

      q('cart-sweet-vermouth')?.click();
      await refresh();
      expect(userState.shoppingListIds()).toEqual([]);
      expect(q('cart-sweet-vermouth')?.getAttribute('aria-pressed')).toBe('false');
    });

    it('"I have it" also takes the ingredient off the shopping list', async () => {
      await select('gin', 'campari');
      q('cart-sweet-vermouth')?.click();
      await refresh();

      q('have-sweet-vermouth')?.click();
      await refresh();

      expect(userState.shoppingListIds()).toEqual([]);
    });
  });
});
