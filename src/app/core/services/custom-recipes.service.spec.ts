import { TestBed } from '@angular/core/testing';
import { Preferences } from '@capacitor/preferences';
import { Cocktail } from '../models/cocktail';
import { Ingredient } from '../models/ingredient';
import { BackupService } from './backup.service';
import { CocktailMatcherService } from './cocktail-matcher.service';
import { CocktailService } from './cocktail.service';
import { CUSTOM_IMAGE } from './custom-recipes';
import { CustomRecipesService } from './custom-recipes.service';
import { IngredientService } from './ingredient.service';
import { UserStateService } from './user-state.service';

const rhubarb: Ingredient = { id: 'my-rhubarb', name: 'Rhubarb syrup', category: 'syrups', custom: true };

const spritz: Cocktail = {
  id: 'my-garden-spritz',
  name: 'Garden Spritz',
  image: CUSTOM_IMAGE,
  method: 'build',
  ingredients: [
    { ingredientId: 'gin', amount: 40, unit: 'ml' },
    { ingredientId: 'my-rhubarb', amount: 15, unit: 'ml' },
    { ingredientId: 'soda-water', unit: 'top up' },
  ],
  instructions: ['Pour over ice.', 'Top up with soda.'],
  custom: true,
};

async function stored(key: string): Promise<unknown> {
  const { value } = await Preferences.get({ key });
  return value === null ? null : JSON.parse(value);
}

/** A new start of the app: the services are created again and read what is stored. */
async function restart(): Promise<CustomRecipesService> {
  TestBed.resetTestingModule();
  const service = TestBed.inject(CustomRecipesService);
  await service.ready;
  return service;
}

describe('CustomRecipesService', () => {
  beforeEach(async () => {
    await Preferences.clear();
  });

  it('starts empty', async () => {
    const service = await restart();

    expect(service.cocktails()).toEqual([]);
    expect(service.ingredients()).toEqual([]);
  });

  it('saves a cocktail with its new ingredient and loads them again after a restart', async () => {
    const service = await restart();

    await service.save(spritz, [rhubarb]);

    expect(service.cocktails()).toEqual([spritz]);
    expect(service.ingredients()).toEqual([rhubarb]);
    expect(await stored('customCocktails')).toEqual([spritz]);
    expect(await stored('customIngredients')).toEqual([rhubarb]);

    const restarted = await restart();
    expect(restarted.cocktails()).toEqual([spritz]);
    expect(restarted.ingredients()).toEqual([rhubarb]);
  });

  it('replaces a cocktail that has the same id and keeps the order', async () => {
    const service = await restart();
    const other: Cocktail = { ...spritz, id: 'my-other', name: 'Other', ingredients: spritz.ingredients.slice(0, 1) };
    await service.save(spritz, [rhubarb]);
    await service.save(other);

    await service.save({ ...spritz, name: 'Garden Spritz 2' }, [rhubarb]);

    expect(service.cocktails().map(({ name }) => name)).toEqual(['Garden Spritz 2', 'Other']);
    expect(service.ingredients()).toEqual([rhubarb]);
  });

  it('removes an ingredient that no recipe uses any more, after an edit and after a delete', async () => {
    const service = await restart();
    await service.save(spritz, [rhubarb]);

    await service.save({ ...spritz, ingredients: spritz.ingredients.filter((item) => item.ingredientId !== 'my-rhubarb') });
    expect(service.ingredients()).toEqual([]);

    await service.save(spritz, [rhubarb]);
    await service.remove(spritz.id);
    expect(service.cocktails()).toEqual([]);
    expect(service.ingredients()).toEqual([]);
    expect(await stored('customIngredients')).toEqual([]);
  });

  it('keeps an ingredient while another recipe still uses it', async () => {
    const service = await restart();
    await service.save(spritz, [rhubarb]);
    await service.save({ ...spritz, id: 'my-second', name: 'Second' });

    await service.remove(spritz.id);

    expect(service.ingredients()).toEqual([rhubarb]);
  });

  it('drops bad stored data without an error', async () => {
    await Preferences.set({ key: 'customCocktails', value: '{not json' });
    await Preferences.set({ key: 'customIngredients', value: JSON.stringify('text') });

    const service = await restart();

    expect(service.cocktails()).toEqual([]);
    expect(service.ingredients()).toEqual([]);
  });

  it('drops a stored cocktail whose ingredient is gone', async () => {
    await Preferences.set({ key: 'customCocktails', value: JSON.stringify([spritz]) });

    const service = await restart();

    // The cocktail needs my-rhubarb, which is not stored, but gin and soda water are enough to keep it.
    expect(service.cocktails()[0].ingredients.map((item) => item.ingredientId)).toEqual(['gin', 'soda-water']);
  });

  it('restores from backup data and clears', async () => {
    const service = await restart();

    await service.restore({ customCocktails: [spritz], customIngredients: [rhubarb] });
    expect(service.backupData()).toEqual({ customCocktails: [spritz], customIngredients: [rhubarb] });

    await service.clear();
    expect(service.backupData()).toEqual({ customCocktails: [], customIngredients: [] });
    expect(await stored('customCocktails')).toEqual([]);
  });
});

describe('recipes of the user in the rest of the app', () => {
  beforeEach(async () => {
    await Preferences.clear();
  });

  async function withRecipe(): Promise<void> {
    await Preferences.set({ key: 'customCocktails', value: JSON.stringify([spritz]) });
    await Preferences.set({ key: 'customIngredients', value: JSON.stringify([rhubarb]) });
    TestBed.resetTestingModule();
  }

  it('adds them after the bundled cocktails and ingredients', async () => {
    await withRecipe();
    const userState = TestBed.inject(UserStateService);
    await userState.ready;
    const cocktails = TestBed.inject(CocktailService);
    const ingredients = TestBed.inject(IngredientService);

    expect(cocktails.getById('my-garden-spritz')?.name).toBe('Garden Spritz');
    expect(cocktails.cocktails().at(-1)?.id).toBe('my-garden-spritz');
    expect(cocktails.getById('negroni')?.custom).toBeUndefined();
    expect(ingredients.getById('my-rhubarb')?.name).toBe('Rhubarb syrup');
    expect(ingredients.listByCategory('rhubarb')).toEqual([{ category: 'syrups', ingredients: [rhubarb] }]);
  });

  it('can be found by name and by the name of an ingredient', async () => {
    await withRecipe();
    await TestBed.inject(UserStateService).ready;
    const cocktails = TestBed.inject(CocktailService);

    expect(cocktails.search('garden').map(({ id }) => id)).toEqual(['my-garden-spritz']);
    expect(cocktails.search('rhubarb').map(({ id }) => id)).toEqual(['my-garden-spritz']);
  });

  it('are matched like the other cocktails', async () => {
    await withRecipe();
    const userState = TestBed.inject(UserStateService);
    await userState.ready;
    const matcher = TestBed.inject(CocktailMatcherService);
    expect(matcher.getMatch('my-garden-spritz')?.missingIngredientIds).toEqual(['gin', 'my-rhubarb', 'soda-water']);

    await userState.addAvailable(['gin', 'soda-water']);
    expect(matcher.missingOne().map((match) => match.cocktail.id)).toContain('my-garden-spritz');

    await userState.toggleIngredient('my-rhubarb');
    expect(matcher.canMake().map((match) => match.cocktail.id)).toContain('my-garden-spritz');
  });

  it('keep favourites, notes, counts and an available own ingredient after a restart', async () => {
    await withRecipe();
    const userState = TestBed.inject(UserStateService);
    await userState.ready;
    await userState.toggleFavourite('my-garden-spritz');
    await userState.setNote('my-garden-spritz', 'Less sugar');
    await userState.markMade('my-garden-spritz');
    await userState.toggleIngredient('my-rhubarb');

    TestBed.resetTestingModule();
    const again = TestBed.inject(UserStateService);
    await again.ready;

    expect(again.favouriteCocktailIds()).toEqual(['my-garden-spritz']);
    expect(again.cocktailNotes()['my-garden-spritz']).toBe('Less sugar');
    expect(again.cocktailMade()['my-garden-spritz'].count).toBe(1);
    expect(again.availableIngredientIds()).toEqual(['my-rhubarb']);
  });

  it('forgetCocktail removes the favourite, note, count and photo of a deleted recipe', async () => {
    await withRecipe();
    const userState = TestBed.inject(UserStateService);
    await userState.ready;
    await userState.toggleFavourite('my-garden-spritz');
    await userState.toggleFavourite('negroni');
    await userState.setNote('my-garden-spritz', 'Less sugar');
    await userState.markMade('my-garden-spritz');
    await userState.setPhoto('my-garden-spritz', 'photo.jpg');

    await userState.forgetCocktail('my-garden-spritz');

    expect(userState.favouriteCocktailIds()).toEqual(['negroni']);
    expect(userState.cocktailNotes()).toEqual({});
    expect(userState.cocktailMade()).toEqual({});
    expect(userState.cocktailPhotos()).toEqual({});
    expect(await stored('favouriteCocktailIds')).toEqual(['negroni']);
  });

  it('go into the backup and come back from it, and an old backup leaves them alone', async () => {
    await withRecipe();
    const userState = TestBed.inject(UserStateService);
    await userState.ready;
    await userState.toggleFavourite('my-garden-spritz');
    const backup = TestBed.inject(BackupService);
    const text = await backup.createBackup();
    expect(JSON.parse(text).data.customCocktails).toEqual([spritz]);
    expect(JSON.parse(text).data.customIngredients).toEqual([rhubarb]);

    // Another phone: nothing is stored there.
    await Preferences.clear();
    TestBed.resetTestingModule();
    const fresh = TestBed.inject(BackupService);
    expect(await fresh.restoreBackup(text)).toEqual({ ok: true });
    expect(TestBed.inject(CocktailService).getById('my-garden-spritz')).toBeDefined();
    expect(TestBed.inject(UserStateService).favouriteCocktailIds()).toEqual(['my-garden-spritz']);
    expect(await stored('customCocktails')).toEqual([spritz]);

    // A backup from before the recipes existed has no recipe keys.
    const old = JSON.parse(text);
    delete old.data.customCocktails;
    delete old.data.customIngredients;
    expect(await fresh.restoreBackup(JSON.stringify(old))).toEqual({ ok: true });
    expect(TestBed.inject(CocktailService).getById('my-garden-spritz')).toBeDefined();
  });
});
