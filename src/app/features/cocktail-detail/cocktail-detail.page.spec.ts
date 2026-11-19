import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { routes } from '../../app.routes';
import { CocktailService } from '../../core/services/cocktail.service';
import { UserStateService } from '../../core/services/user-state.service';
import { CocktailDetailPage } from './cocktail-detail.page';

describe('CocktailDetailPage', () => {
  let fixture: ComponentFixture<CocktailDetailPage>;
  let userState: UserStateService;

  const root = (): HTMLElement => fixture.nativeElement;
  const q = (testId: string): HTMLElement | null => root().querySelector(`[data-testid="${testId}"]`);
  const text = (testId: string): string => q(testId)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const ingredient = (id: string): HTMLElement | null => q(`ingredient-${id}`);
  const open = (id: string): void => {
    fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
  };
  const select = async (...ids: string[]): Promise<void> => {
    for (const id of ids) {
      await userState.toggleIngredient(id);
    }
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await Preferences.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    userState = TestBed.inject(UserStateService);
    await userState.ready;
    fixture = TestBed.createComponent(CocktailDetailPage);
  });

  describe('recipe (feature 4.1)', () => {
    beforeEach(() => open('negroni'));

    it('shows the image, the name and the preparation method', () => {
      const negroni = TestBed.inject(CocktailService).getById('negroni');
      const image = root().querySelector('img');

      expect(text('name')).toBe('Negroni');
      expect(text('method')).toBe('stir');
      expect(image?.getAttribute('src')).toContain(negroni?.image);
      expect(image?.getAttribute('alt')).toBe('Negroni');
    });

    it('shows each ingredient with its name, amount and unit', () => {
      expect(text('ingredient-gin')).toContain('Gin');
      expect(text('amount-gin')).toBe('30 ml');
      expect(text('amount-sweet-vermouth')).toBe('30 ml');
    });

    it('shows only the unit when an ingredient has no amount', () => {
      expect(text('amount-ice')).toBe('as needed');
    });

    it('shows the numbered steps in order', () => {
      const negroni = TestBed.inject(CocktailService).getById('negroni');
      const list = q('steps');
      const steps = Array.from(list?.querySelectorAll('li') ?? []).map((item) => item.textContent?.trim());

      expect(list?.tagName).toBe('OL');
      expect(steps).toEqual(negroni?.instructions);
    });

    it('has a back button to the tabs', () => {
      const back = root().querySelector('ion-back-button');

      expect(back).not.toBeNull();
      expect(back?.getAttribute('default-href') ?? (back as { defaultHref?: string }).defaultHref).toBe(
        '/tabs/discover',
      );
    });
  });

  describe('missing and optional ingredients (feature 4.2)', () => {
    beforeEach(() => open('negroni'));

    it('highlights the required ingredients the user lacks, and only those', async () => {
      await select('gin', 'campari');

      expect(ingredient('sweet-vermouth')?.getAttribute('data-missing')).toBe('true');
      expect(text('missing-sweet-vermouth')).toContain('Missing');
      expect(ingredient('gin')?.getAttribute('data-missing')).toBe('false');
      expect(q('missing-gin')).toBeNull();
      expect(q('missing-campari')).toBeNull();
    });

    it('highlights nothing when the user has all the ingredients', async () => {
      await select('gin', 'campari', 'sweet-vermouth');

      expect(root().querySelectorAll('[data-missing="true"]').length).toBe(0);
    });

    it('updates the highlighting when an ingredient is selected', async () => {
      await select('gin');
      expect(q('missing-campari')).not.toBeNull();

      await select('campari');

      expect(q('missing-campari')).toBeNull();
      expect(q('missing-sweet-vermouth')).not.toBeNull();
    });

    it('never marks a staple as missing', () => {
      expect(q('missing-ice')).toBeNull();
      expect(ingredient('ice')?.getAttribute('data-missing')).toBe('false');
    });

    it('labels an optional ingredient as optional and never as missing', () => {
      expect(text('optional-orange')).toContain('optional');
      expect(q('optional-gin')).toBeNull();
      expect(q('missing-orange')).toBeNull();
    });
  });

  describe('favourite toggle (feature 6.1)', () => {
    it('shows that the cocktail is not a favourite and marks it when tapped', async () => {
      open('negroni');
      const button = q('favourite') as HTMLElement;
      expect(button.getAttribute('aria-pressed')).toBe('false');

      button.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(userState.favouriteCocktailIds()).toEqual(['negroni']);
      expect(q('favourite')?.getAttribute('aria-pressed')).toBe('true');
    });

    it('unmarks a favourite when tapped again', async () => {
      open('negroni');
      await userState.toggleFavourite('negroni');
      fixture.detectChanges();
      expect(q('favourite')?.getAttribute('aria-pressed')).toBe('true');

      (q('favourite') as HTMLElement).click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(userState.favouriteCocktailIds()).toEqual([]);
      expect(q('favourite')?.getAttribute('aria-pressed')).toBe('false');
    });

    it('shows a stored favourite as marked after a restart', async () => {
      await Preferences.set({ key: 'favouriteCocktailIds', value: JSON.stringify(['negroni']) });
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      await TestBed.inject(UserStateService).ready;
      fixture = TestBed.createComponent(CocktailDetailPage);
      open('negroni');

      expect(q('favourite')?.getAttribute('aria-pressed')).toBe('true');
    });
  });

  describe('before the stored state is loaded', () => {
    it('shows the recipe but neither the user state parts nor an empty state', async () => {
      await Preferences.clear();
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      const early = TestBed.createComponent(CocktailDetailPage);
      early.componentRef.setInput('id', 'negroni');
      early.detectChanges();
      const element = early.nativeElement as HTMLElement;

      expect(element.querySelector('[data-testid="name"]')?.textContent?.trim()).toBe('Negroni');
      expect(element.querySelector('[data-testid="favourite"]')).toBeNull();
      expect(element.querySelector('[data-testid="ingredients"]')).toBeNull();
      expect(element.querySelector('[data-testid="not-found"]')).toBeNull();

      await TestBed.inject(UserStateService).ready;
      early.detectChanges();

      expect(element.querySelector('[data-testid="favourite"]')).not.toBeNull();
      expect(element.querySelector('[data-testid="ingredients"]')).not.toBeNull();
    });
  });

  describe('unknown cocktail', () => {
    it('shows a message and a way back instead of crashing', () => {
      open('no-such-cocktail');

      expect(text('not-found')).toContain('not found');
      expect(q('name')).toBeNull();
      expect(q('favourite')).toBeNull();
      expect(q('not-found')?.querySelector('ion-button')).not.toBeNull();
    });

    it('opens Discover from the message', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter([{ path: 'tabs/discover', children: [] }])] });
      await TestBed.inject(UserStateService).ready;
      fixture = TestBed.createComponent(CocktailDetailPage);
      open('no-such-cocktail');

      (q('not-found')?.querySelector('ion-button') as HTMLElement).click();
      await fixture.whenStable();

      expect(TestBed.inject(Router).url).toBe('/tabs/discover');
    });

    it('shows the not-found message when there is no id at all', () => {
      fixture.detectChanges();

      expect(q('not-found')).not.toBeNull();
    });
  });
});

describe('cocktail detail route', () => {
  it('is a lazy route outside the tab bar', async () => {
    const route = routes.find((candidate) => candidate.path === 'cocktail/:id');

    expect(route).toBeDefined();
    const component = await route?.loadComponent?.();
    expect(component).toBe(CocktailDetailPage);
  });
});
