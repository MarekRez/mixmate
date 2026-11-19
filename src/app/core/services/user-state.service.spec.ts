import { TestBed } from '@angular/core/testing';
import { Preferences } from '@capacitor/preferences';
import { UserStateService } from './user-state.service';

const INGREDIENTS_KEY = 'availableIngredientIds';
const FAVOURITES_KEY = 'favouriteCocktailIds';
const PHOTOS_KEY = 'cocktailPhotos';

async function stored(key: string): Promise<string | null> {
  return (await Preferences.get({ key })).value;
}

/** Creates the service after the given raw values were placed in storage, and waits until it has loaded them. */
async function createService(raw: Record<string, string> = {}): Promise<UserStateService> {
  for (const [key, value] of Object.entries(raw)) {
    await Preferences.set({ key, value });
  }
  const service = TestBed.inject(UserStateService);
  await service.ready;
  return service;
}

describe('UserStateService', () => {
  beforeEach(async () => {
    await Preferences.clear();
  });

  describe('loaded', () => {
    it('is false until the stored values are loaded and true afterwards', async () => {
      const service = TestBed.inject(UserStateService);

      expect(service.loaded()).toBe(false);

      await service.ready;

      expect(service.loaded()).toBe(true);
    });

    it('becomes true also when the stored data is corrupted', async () => {
      await Preferences.set({ key: INGREDIENTS_KEY, value: '{not json' });
      const service = TestBed.inject(UserStateService);

      await service.ready;

      expect(service.loaded()).toBe(true);
      expect(service.availableIngredientIds()).toEqual([]);
    });
  });

  describe('defaults', () => {
    it('starts empty when nothing is stored', async () => {
      const service = await createService();

      expect(service.availableIngredientIds()).toEqual([]);
      expect(service.favouriteCocktailIds()).toEqual([]);
      expect(service.cocktailPhotos()).toEqual({});
    });
  });

  describe('toggleIngredient', () => {
    it('marks an ingredient as available and unmarks it again', async () => {
      const service = await createService();

      await service.toggleIngredient('gin');
      expect(service.availableIngredientIds()).toEqual(['gin']);

      await service.toggleIngredient('gin');
      expect(service.availableIngredientIds()).toEqual([]);
    });

    it('keeps the other ingredients', async () => {
      const service = await createService();

      await service.toggleIngredient('gin');
      await service.toggleIngredient('campari');
      await service.toggleIngredient('gin');

      expect(service.availableIngredientIds()).toEqual(['campari']);
    });

    it('saves immediately', async () => {
      const service = await createService();

      await service.toggleIngredient('gin');

      expect(JSON.parse((await stored(INGREDIENTS_KEY)) ?? 'null')).toEqual(['gin']);
    });

    it('is remembered after a restart (feature 2.3)', async () => {
      const first = await createService();
      await first.toggleIngredient('gin');
      await first.toggleIngredient('campari');
      TestBed.resetTestingModule();

      const second = await createService();

      expect(second.availableIngredientIds()).toEqual(['gin', 'campari']);
    });
  });

  describe('toggleFavourite', () => {
    it('adds and removes a favourite', async () => {
      const service = await createService();

      await service.toggleFavourite('negroni');
      expect(service.favouriteCocktailIds()).toEqual(['negroni']);

      await service.toggleFavourite('negroni');
      expect(service.favouriteCocktailIds()).toEqual([]);
    });

    it('is remembered after a restart (feature 6.1)', async () => {
      const first = await createService();
      await first.toggleFavourite('negroni');
      TestBed.resetTestingModule();

      const second = await createService();

      expect(second.favouriteCocktailIds()).toEqual(['negroni']);
      expect(JSON.parse((await stored(FAVOURITES_KEY)) ?? 'null')).toEqual(['negroni']);
    });
  });

  describe('setPhoto', () => {
    it('stores the file name for a cocktail and replaces the previous one', async () => {
      const service = await createService();

      await service.setPhoto('negroni', 'negroni-1.jpeg');
      await service.setPhoto('negroni', 'negroni-2.jpeg');
      await service.setPhoto('mojito', 'mojito-1.jpeg');

      expect(service.cocktailPhotos()).toEqual({ negroni: 'negroni-2.jpeg', mojito: 'mojito-1.jpeg' });
    });

    it('removes the reference when the file name is null', async () => {
      const service = await createService();
      await service.setPhoto('negroni', 'negroni-1.jpeg');

      await service.setPhoto('negroni', null);

      expect(service.cocktailPhotos()).toEqual({});
    });

    it('is remembered after a restart (feature 7.2)', async () => {
      const first = await createService();
      await first.setPhoto('negroni', 'negroni-1.jpeg');
      TestBed.resetTestingModule();

      const second = await createService();

      expect(second.cocktailPhotos()).toEqual({ negroni: 'negroni-1.jpeg' });
      expect(JSON.parse((await stored(PHOTOS_KEY)) ?? 'null')).toEqual({ negroni: 'negroni-1.jpeg' });
    });
  });

  describe('stored values that cannot be used (feature 2.3)', () => {
    it('falls back to empty defaults for invalid JSON', async () => {
      const service = await createService({
        [INGREDIENTS_KEY]: '{not json',
        [FAVOURITES_KEY]: 'also not json',
        [PHOTOS_KEY]: '',
      });

      expect(service.availableIngredientIds()).toEqual([]);
      expect(service.favouriteCocktailIds()).toEqual([]);
      expect(service.cocktailPhotos()).toEqual({});
    });

    it('falls back to empty defaults for values of the wrong type', async () => {
      const service = await createService({
        [INGREDIENTS_KEY]: '{"gin": true}',
        [FAVOURITES_KEY]: '"negroni"',
        [PHOTOS_KEY]: '["negroni-1.jpeg"]',
      });

      expect(service.availableIngredientIds()).toEqual([]);
      expect(service.favouriteCocktailIds()).toEqual([]);
      expect(service.cocktailPhotos()).toEqual({});
    });

    it('drops list items that are not strings and removes duplicates', async () => {
      const service = await createService({
        [INGREDIENTS_KEY]: '["gin", 5, null, "gin", "campari"]',
      });

      expect(service.availableIngredientIds()).toEqual(['gin', 'campari']);
    });

    it('drops photo entries whose file name is not a string', async () => {
      const service = await createService({
        [PHOTOS_KEY]: '{"negroni": "negroni-1.jpeg", "mojito": 7}',
      });

      expect(service.cocktailPhotos()).toEqual({ negroni: 'negroni-1.jpeg' });
    });

    it('ignores ids that no longer exist in the dataset', async () => {
      const service = await createService({
        [INGREDIENTS_KEY]: '["gin", "unicorn-tears"]',
        [FAVOURITES_KEY]: '["negroni", "removed-cocktail"]',
        [PHOTOS_KEY]: '{"negroni": "negroni-1.jpeg", "removed-cocktail": "x.jpeg"}',
      });

      expect(service.availableIngredientIds()).toEqual(['gin']);
      expect(service.favouriteCocktailIds()).toEqual(['negroni']);
      expect(service.cocktailPhotos()).toEqual({ negroni: 'negroni-1.jpeg' });
    });

    it('can be used and saved after loading bad data', async () => {
      const service = await createService({ [INGREDIENTS_KEY]: '{not json' });

      await service.toggleIngredient('gin');

      expect(service.availableIngredientIds()).toEqual(['gin']);
      expect(JSON.parse((await stored(INGREDIENTS_KEY)) ?? 'null')).toEqual(['gin']);
    });
  });

  describe('change before loading has finished', () => {
    it('is applied on top of the stored values', async () => {
      await Preferences.set({ key: INGREDIENTS_KEY, value: '["gin"]' });
      const service = TestBed.inject(UserStateService);

      await service.toggleIngredient('campari');

      expect(service.availableIngredientIds()).toEqual(['gin', 'campari']);
    });
  });
});
