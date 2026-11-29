import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { CocktailService } from '../../core/services/cocktail.service';
import { CustomRecipesService } from '../../core/services/custom-recipes.service';
import { UserStateService } from '../../core/services/user-state.service';
import { CocktailCardComponent } from '../../shared/components/cocktail-card/cocktail-card.component';
import { CocktailDetailPage } from '../cocktail-detail/cocktail-detail.page';
import { CocktailsPage } from '../cocktails/cocktails.page';
import { SettingsPage } from '../settings/settings.page';

const fizz = {
  id: 'my-fizz',
  name: 'Fizz',
  image: 'assets/images/custom-cocktail.svg',
  method: 'build',
  ingredients: [
    { ingredientId: 'gin', unit: 'ml', amount: 40 },
    { ingredientId: 'soda-water', unit: 'top up' },
  ],
  instructions: ['Pour.'],
  custom: true,
};

async function start(): Promise<UserStateService> {
  await Preferences.set({ key: 'customCocktails', value: JSON.stringify([fizz]) });
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const userState = TestBed.inject(UserStateService);
  await userState.ready;
  return userState;
}

function helpers<T>(fixture: () => ComponentFixture<T>) {
  const q = (testId: string): HTMLElement | null => fixture().nativeElement.querySelector(`[data-testid="${testId}"]`);
  const refresh = async (): Promise<void> => {
    await fixture().whenStable();
    fixture().detectChanges();
  };
  const click = async (testId: string): Promise<void> => {
    q(testId)?.click();
    await refresh();
  };
  return { q, refresh, click };
}

describe('recipes of the user on the screens', () => {
  beforeEach(async () => {
    await Preferences.clear();
  });

  describe('card', () => {
    it('shows "My recipe" for a recipe of the user and nothing for a bundled cocktail', async () => {
      await start();
      const cocktails = TestBed.inject(CocktailService);
      const show = (id: string): HTMLElement => {
        const fixture = TestBed.createComponent(CocktailCardComponent);
        fixture.componentRef.setInput('cocktail', cocktails.getById(id));
        fixture.detectChanges();
        return fixture.nativeElement;
      };

      expect(show('my-fizz').querySelector('[data-testid="mine"]')?.textContent).toBe('My recipe');
      expect(show('negroni').querySelector('[data-testid="mine"]')).toBeNull();
    });
  });

  describe('Cocktails page', () => {
    let fixture: ComponentFixture<CocktailsPage>;
    const h = helpers(() => fixture);

    it('has a button that opens the form for a new recipe', async () => {
      await start();
      fixture = TestBed.createComponent(CocktailsPage);
      await h.refresh();

      expect(h.q('new-recipe')?.getAttribute('routerLink')).toBe('/recipe/new');
    });

    it('lists the recipes of the user and has the "My recipes" filter only when there is one', async () => {
      await start();
      fixture = TestBed.createComponent(CocktailsPage);
      await h.refresh();

      expect(h.q('count')?.textContent).toContain(`${TestBed.inject(CocktailService).cocktails().length} cocktails`);
      expect(h.q('filter-mine')).not.toBeNull();

      await h.click('filter-mine');
      const names = Array.from(fixture.nativeElement.querySelectorAll('[data-testid="name"]')).map(
        (item) => (item as HTMLElement).textContent?.trim(),
      );
      expect(names).toEqual(['Fizz']);
    });

    it('has no "My recipes" filter without a recipe', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      await TestBed.inject(UserStateService).ready;
      fixture = TestBed.createComponent(CocktailsPage);
      await h.refresh();

      expect(h.q('filter-mine')).toBeNull();
    });
  });

  describe('detail page', () => {
    let fixture: ComponentFixture<CocktailDetailPage>;
    let navigate: ReturnType<typeof vi.spyOn>;
    const h = helpers(() => fixture);

    async function open(id: string): Promise<UserStateService> {
      const userState = await start();
      navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      fixture = TestBed.createComponent(CocktailDetailPage);
      fixture.componentRef.setInput('id', id);
      await h.refresh();
      return userState;
    }

    it('has "My recipe", an edit link and a delete button for a recipe of the user', async () => {
      await open('my-fizz');

      expect(h.q('mine')).not.toBeNull();
      expect(h.q('edit-recipe')?.getAttribute('ng-reflect-router-link') ?? h.q('edit-recipe')?.getAttribute('href')).toBeTruthy();
      expect(h.q('delete-recipe')).not.toBeNull();
      expect(h.q('strength')?.textContent).toContain('alcohol');
      expect(h.q('amount-gin')?.textContent?.trim()).toBe('40 ml (1.4 oz)');
      expect(h.q('amount-soda-water')?.textContent?.trim()).toBe('top up');
    });

    it('has none of that for a bundled cocktail', async () => {
      await open('negroni');

      expect(h.q('mine')).toBeNull();
      expect(h.q('own-recipe')).toBeNull();
    });

    it('asks before it deletes, and cancel keeps the recipe', async () => {
      await open('my-fizz');

      await h.click('delete-recipe');
      expect(h.q('delete-confirm')).not.toBeNull();
      await h.click('delete-cancel');

      expect(h.q('delete-recipe')).not.toBeNull();
      expect(TestBed.inject(CustomRecipesService).cocktails()).toHaveLength(1);
    });

    it('deletes the recipe with its favourite and note, and goes back to the list', async () => {
      const userState = await open('my-fizz');
      await userState.toggleFavourite('my-fizz');
      await userState.setNote('my-fizz', 'Nice');

      await h.click('delete-recipe');
      await h.click('delete-confirm');

      expect(TestBed.inject(CustomRecipesService).cocktails()).toEqual([]);
      expect(TestBed.inject(CocktailService).getById('my-fizz')).toBeUndefined();
      expect(userState.favouriteCocktailIds()).toEqual([]);
      expect(userState.cocktailNotes()).toEqual({});
      expect(navigate).toHaveBeenCalledWith(['/tabs/cocktails'], { replaceUrl: true });
    });
  });

  describe('Settings page', () => {
    it('deletes the recipes of the user together with the rest of the data', async () => {
      await start();
      const fixture = TestBed.createComponent(SettingsPage);
      const h = helpers(() => fixture);
      await h.refresh();

      await h.click('reset');
      expect(fixture.nativeElement.textContent).toContain('your own recipes');
      await h.click('reset-confirm');

      expect(TestBed.inject(CustomRecipesService).cocktails()).toEqual([]);
      expect(JSON.parse((await Preferences.get({ key: 'customCocktails' })).value ?? 'null')).toEqual([]);
    });
  });
});
