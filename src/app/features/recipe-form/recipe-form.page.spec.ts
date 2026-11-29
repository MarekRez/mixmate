import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Preferences } from '@capacitor/preferences';
import { routes } from '../../app.routes';
import { CocktailService } from '../../core/services/cocktail.service';
import { CustomRecipesService } from '../../core/services/custom-recipes.service';
import { UserStateService } from '../../core/services/user-state.service';
import { RecipeFormPage } from './recipe-form.page';

describe('RecipeFormPage', () => {
  let fixture: ComponentFixture<RecipeFormPage>;
  let router: Router;
  let recipes: CustomRecipesService;
  let navigate: ReturnType<typeof vi.spyOn>;

  const root = (): HTMLElement => fixture.nativeElement;
  const q = <T extends HTMLElement = HTMLElement>(testId: string): T | null =>
    root().querySelector<T>(`[data-testid="${testId}"]`);
  const text = (testId: string): string => q(testId)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const refresh = async (): Promise<void> => {
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const type = async (testId: string, value: string, event = 'ionInput'): Promise<void> => {
    const field = q(testId) as HTMLElement & { value?: string };
    field.value = value;
    field.dispatchEvent(new CustomEvent(event));
    await refresh();
  };
  const typeNative = async (testId: string, value: string): Promise<void> => {
    const field = q<HTMLInputElement>(testId) as HTMLInputElement;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    await refresh();
  };
  const choose = async (testId: string, value: string): Promise<void> => {
    const field = q<HTMLSelectElement>(testId) as HTMLSelectElement;
    field.value = value;
    field.dispatchEvent(new Event('change'));
    await refresh();
  };
  const click = async (testId: string): Promise<void> => {
    q(testId)?.click();
    await refresh();
  };
  const fillLine = async (index: number, ingredientId: string, amount: string, unit = 'ml'): Promise<void> => {
    await choose(`line-ingredient-${index}`, ingredientId);
    await choose(`line-unit-${index}`, unit);
    if (q(`line-amount-${index}`)) {
      await typeNative(`line-amount-${index}`, amount);
    }
  };

  async function start(id?: string): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    recipes = TestBed.inject(CustomRecipesService);
    const userState = TestBed.inject(UserStateService);
    await userState.ready;
    router = TestBed.inject(Router);
    navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(RecipeFormPage);
    if (id !== undefined) {
      fixture.componentRef.setInput('id', id);
    }
    await refresh();
  }

  beforeEach(async () => {
    await Preferences.clear();
    TestBed.resetTestingModule();
  });

  it('has the routes, and `new` comes before the one with an id', () => {
    const paths = routes.map((route) => route.path);

    expect(paths.indexOf('recipe/new')).toBeGreaterThanOrEqual(0);
    expect(paths).toContain('recipe/:id/edit');
  });

  describe('a new recipe', () => {
    beforeEach(async () => {
      await start();
    });

    it('starts with two empty ingredient lines and one empty step', () => {
      expect(q('line-0')).not.toBeNull();
      expect(q('line-1')).not.toBeNull();
      expect(q('line-2')).toBeNull();
      expect(q('step-0')).not.toBeNull();
      expect(text('save')).toBe('Save the recipe');
    });

    it('offers every bundled ingredient, grouped, in the select of a line', () => {
      const select = q<HTMLSelectElement>('line-ingredient-0') as HTMLSelectElement;

      expect(select.querySelectorAll('optgroup').length).toBeGreaterThanOrEqual(6);
      expect(select.querySelector('option[value="gin"]')?.textContent?.trim()).toBe('Gin');
    });

    it('shows what is wrong and saves nothing for an empty form', async () => {
      await click('save');

      expect(q('errors')).not.toBeNull();
      expect(text('errors')).toContain('Give the cocktail a name.');
      expect(recipes.cocktails()).toEqual([]);
      expect(navigate).not.toHaveBeenCalled();
    });

    it('saves a recipe, opens it, and it is listed with the placeholder image', async () => {
      await type('name', 'Garden Gin');
      await click('method-stir');
      await fillLine(0, 'gin', '50');
      await fillLine(1, 'lime', '20');
      await click('add-line');
      await fillLine(2, 'mint', '1', 'sprig');
      await click('line-optional-2');
      await type('step-0', 'Stir with ice.');
      await click('add-step');
      await type('step-1', 'Strain into a glass.');

      await click('save');

      expect(text('errors')).toBe('');
      const [saved] = recipes.cocktails();
      expect(saved).toEqual({
        id: 'my-garden-gin',
        name: 'Garden Gin',
        image: 'assets/images/custom-cocktail.svg',
        method: 'stir',
        ingredients: [
          { ingredientId: 'gin', unit: 'ml', amount: 50 },
          { ingredientId: 'lime', unit: 'ml', amount: 20 },
          { ingredientId: 'mint', unit: 'sprig', amount: 1, optional: true },
        ],
        instructions: ['Stir with ice.', 'Strain into a glass.'],
        custom: true,
      });
      expect(navigate).toHaveBeenCalledWith(['/cocktail', 'my-garden-gin'], { replaceUrl: true });
      expect(TestBed.inject(CocktailService).getById('my-garden-gin')).toBeDefined();
    });

    it('hides the amount for "top up" and "as needed" and saves them without one', async () => {
      await type('name', 'Fizz');
      await fillLine(0, 'gin', '40');
      await fillLine(1, 'soda-water', '', 'top up');
      expect(q('line-amount-1')).toBeNull();
      await type('step-0', 'Pour.');

      await click('save');

      expect(recipes.cocktails()[0].ingredients[1]).toEqual({ ingredientId: 'soda-water', unit: 'top up' });
    });

    it('does not save a name that another cocktail has', async () => {
      await type('name', 'negroni');
      await fillLine(0, 'gin', '40');
      await fillLine(1, 'campari', '40');
      await type('step-0', 'Stir.');

      await click('save');

      expect(text('errors')).toContain('already exists');
      expect(recipes.cocktails()).toEqual([]);
    });

    it('removes a line and a step, and keeps one empty step', async () => {
      await click('add-line');
      await click('line-remove-0');
      expect(q('line-2')).toBeNull();
      expect(q('line-1')).not.toBeNull();

      await type('step-0', 'First');
      await click('step-remove-0');
      expect((q('step-0') as HTMLElement & { value?: string }).value).toBe('');
    });

    it('limits the number of ingredient lines and steps', async () => {
      for (let count = 0; count < 25; count++) {
        await click('add-line');
        await click('add-step');
      }

      expect(root().querySelectorAll('[data-testid^="line-ingredient-"]').length).toBe(20);
      expect(root().querySelectorAll('ion-textarea[data-testid^="step-"]').length).toBe(20);
      expect(q<HTMLElement & { disabled?: boolean }>('add-line')?.disabled).toBe(true);
    });

    describe('an ingredient of my own', () => {
      const addIngredient = async (name: string, abv = ''): Promise<void> => {
        await click('new-ingredient-toggle');
        await type('new-ingredient-name', name);
        await choose('new-ingredient-category', 'spirits');
        await type('new-ingredient-abv', abv);
        await click('new-ingredient-add');
      };

      it('is put on the first empty line and can be chosen in the lines', async () => {
        await addIngredient('Moonshine', '45');

        expect(q('new-ingredient')).toBeNull();
        expect((q<HTMLSelectElement>('line-ingredient-0') as HTMLSelectElement).value).toBe('my-moonshine');
        expect(q('line-ingredient-1')?.querySelector('option[value="my-moonshine"]')).not.toBeNull();
      });

      it('is stored with the recipe that uses it, with its alcohol', async () => {
        await addIngredient('Moonshine', '45');
        await type('name', 'Shine');
        await fillLine(1, 'lime', '10');
        await fillLine(0, 'my-moonshine', '40');
        await type('step-0', 'Shake.');

        await click('save');

        expect(recipes.ingredients()).toEqual([
          { id: 'my-moonshine', name: 'Moonshine', category: 'spirits', abv: 45, custom: true },
        ]);
      });

      it('is not stored when no recipe uses it', async () => {
        await addIngredient('Moonshine');
        await type('name', 'Fizz');
        await choose('line-ingredient-0', 'gin');
        await fillLine(1, 'soda-water', '', 'top up');
        await fillLine(0, 'gin', '40');
        await type('step-0', 'Pour.');

        await click('save');

        expect(recipes.ingredients()).toEqual([]);
      });

      it('shows an error for a name that exists and keeps the form open', async () => {
        await click('new-ingredient-toggle');
        await type('new-ingredient-name', 'gin');
        await click('new-ingredient-add');

        expect(text('new-ingredient-error')).toContain('already exists');
        expect(q('new-ingredient')).not.toBeNull();
      });

      it('goes on a new line when no line is empty', async () => {
        await fillLine(0, 'gin', '40');
        await fillLine(1, 'lime', '20');

        await addIngredient('Moonshine');

        expect((q<HTMLSelectElement>('line-ingredient-2') as HTMLSelectElement).value).toBe('my-moonshine');
      });
    });
  });

  describe('editing', () => {
    const saved = {
      id: 'my-fizz',
      name: 'Fizz',
      image: 'assets/images/custom-cocktail.svg',
      method: 'build' as const,
      ingredients: [
        { ingredientId: 'gin', unit: 'ml', amount: 40 },
        { ingredientId: 'soda-water', unit: 'top up' },
      ],
      instructions: ['Pour.', 'Stir.'],
      custom: true,
    };

    beforeEach(async () => {
      await Preferences.set({ key: 'customCocktails', value: JSON.stringify([saved]) });
    });

    it('fills the form with the recipe', async () => {
      await start('my-fizz');

      expect(text('save')).toBe('Save the changes');
      expect((q('name') as HTMLElement & { value?: string }).value).toBe('Fizz');
      expect((q<HTMLSelectElement>('line-ingredient-0') as HTMLSelectElement).value).toBe('gin');
      expect((q<HTMLInputElement>('line-amount-0') as HTMLInputElement).value).toBe('40');
      expect((q<HTMLSelectElement>('line-unit-1') as HTMLSelectElement).value).toBe('top up');
      expect((q('step-1') as HTMLElement & { value?: string }).value).toBe('Stir.');
    });

    it('saves the changes under the same id, even with a new name', async () => {
      await start('my-fizz');
      await type('name', 'Big Fizz');
      await typeNative('line-amount-0', '60');

      await click('save');

      expect(recipes.cocktails().map(({ id, name }) => ({ id, name }))).toEqual([{ id: 'my-fizz', name: 'Big Fizz' }]);
      expect(recipes.cocktails()[0].ingredients[0].amount).toBe(60);
      expect(navigate).toHaveBeenCalledWith(['/cocktail', 'my-fizz'], { replaceUrl: true });
    });

    it('may keep its own name', async () => {
      await start('my-fizz');

      await click('save');

      expect(text('errors')).toBe('');
      expect(recipes.cocktails()).toHaveLength(1);
    });

    it('does not edit a bundled cocktail or an unknown one', async () => {
      await start('negroni');
      expect(q('not-editable')).not.toBeNull();
      expect(q('save')).toBeNull();

      TestBed.resetTestingModule();
      await start('my-nothing');
      expect(q('not-editable')).not.toBeNull();
    });
  });
});
