import { TestBed } from '@angular/core/testing';
import { Preferences } from '@capacitor/preferences';
import { MAX_NOTE_LENGTH, UserStateService } from './user-state.service';

async function stored(key: string): Promise<unknown> {
  const { value } = await Preferences.get({ key });
  return value === null ? null : JSON.parse(value);
}

async function createService(raw: Record<string, string> = {}): Promise<UserStateService> {
  for (const [key, value] of Object.entries(raw)) {
    await Preferences.set({ key, value });
  }
  const service = TestBed.inject(UserStateService);
  await service.ready;
  return service;
}

describe('UserStateService extras (shopping list, notes, made-it counts, backup)', () => {
  beforeEach(async () => {
    await Preferences.clear();
  });

  describe('shopping list', () => {
    it('starts empty and toggles an ingredient on and off, saving each change', async () => {
      const service = await createService();
      expect(service.shoppingListIds()).toEqual([]);

      await service.toggleShopping('campari');
      expect(service.shoppingListIds()).toEqual(['campari']);
      expect(await stored('shoppingListIds')).toEqual(['campari']);

      await service.toggleShopping('campari');
      expect(service.shoppingListIds()).toEqual([]);
      expect(await stored('shoppingListIds')).toEqual([]);
    });

    it('adds several ingredients without duplicates, skipping unknown and available ones', async () => {
      const service = await createService({ availableIngredientIds: JSON.stringify(['gin']) });

      await service.addToShopping(['gin', 'campari', 'campari', 'no-such-thing', 'lime']);

      expect(service.shoppingListIds()).toEqual(['campari', 'lime']);
    });

    it('moves a bought ingredient from the list to the available ingredients', async () => {
      const service = await createService({ shoppingListIds: JSON.stringify(['campari', 'lime']) });

      await service.markBought('campari');

      expect(service.shoppingListIds()).toEqual(['lime']);
      expect(service.availableIngredientIds()).toEqual(['campari']);
      expect(await stored('availableIngredientIds')).toEqual(['campari']);
      expect(await stored('shoppingListIds')).toEqual(['lime']);
    });

    it('does not make an ingredient available twice when it is bought again', async () => {
      const service = await createService({ availableIngredientIds: JSON.stringify(['lime']) });

      await service.markBought('lime');

      expect(service.availableIngredientIds()).toEqual(['lime']);
    });

    it('drops unknown ids and bad data when loading', async () => {
      const service = await createService({ shoppingListIds: JSON.stringify(['campari', 'gone', 7, 'campari']) });
      expect(service.shoppingListIds()).toEqual(['campari']);

      TestBed.resetTestingModule();
      await Preferences.set({ key: 'shoppingListIds', value: '{broken' });
      const again = await createService();
      expect(again.shoppingListIds()).toEqual([]);
    });
  });

  describe('addAvailable', () => {
    it('adds known ingredients once and keeps the ones that are there', async () => {
      const service = await createService({ availableIngredientIds: JSON.stringify(['gin']) });

      await service.addAvailable(['gin', 'vodka', 'vodka', 'no-such-thing']);

      expect(service.availableIngredientIds()).toEqual(['gin', 'vodka']);
      expect(await stored('availableIngredientIds')).toEqual(['gin', 'vodka']);
    });
  });

  describe('notes', () => {
    it('saves a note, replaces it, and removes it when it is empty', async () => {
      const service = await createService();

      await service.setNote('negroni', 'Less sweet vermouth');
      expect(service.cocktailNotes()).toEqual({ negroni: 'Less sweet vermouth' });
      expect(await stored('cocktailNotes')).toEqual({ negroni: 'Less sweet vermouth' });

      await service.setNote('negroni', 'Orange peel, not slice');
      expect(service.cocktailNotes()['negroni']).toBe('Orange peel, not slice');

      await service.setNote('negroni', '   ');
      expect(service.cocktailNotes()).toEqual({});
    });

    it('cuts a very long note', async () => {
      const service = await createService();

      await service.setNote('negroni', 'x'.repeat(MAX_NOTE_LENGTH + 50));

      expect(service.cocktailNotes()['negroni']).toHaveLength(MAX_NOTE_LENGTH);
    });

    it('keeps only usable notes of known cocktails when loading', async () => {
      const service = await createService({
        cocktailNotes: JSON.stringify({ negroni: 'good', gone: 'old', daiquiri: '', mojito: 5 }),
      });

      expect(service.cocktailNotes()).toEqual({ negroni: 'good' });
    });
  });

  describe('made it', () => {
    it('counts how often a cocktail was made and remembers the last day', async () => {
      const service = await createService();

      await service.markMade('negroni', new Date(2026, 10, 28));
      await service.markMade('negroni', new Date(2026, 10, 29));
      await service.markMade('daiquiri', new Date(2026, 10, 29));

      expect(service.cocktailMade()).toEqual({
        negroni: { count: 2, last: '2026-11-29' },
        daiquiri: { count: 1, last: '2026-11-29' },
      });
      expect(await stored('cocktailMade')).toEqual(service.cocktailMade());
    });

    it('keeps only usable entries of known cocktails when loading', async () => {
      const service = await createService({
        cocktailMade: JSON.stringify({
          negroni: { count: 3, last: '2026-11-01' },
          gone: { count: 1, last: '2026-11-01' },
          daiquiri: { count: 0, last: '2026-11-01' },
          mojito: { count: 1.5, last: '2026-11-01' },
          manhattan: { count: 1 },
          margarita: null,
        }),
      });

      expect(service.cocktailMade()).toEqual({ negroni: { count: 3, last: '2026-11-01' } });
    });
  });

  describe('backup', () => {
    it('gives all data except the photos', async () => {
      const service = await createService();
      await service.toggleIngredient('gin');
      await service.toggleFavourite('negroni');
      await service.toggleShopping('campari');
      await service.setNote('negroni', 'note');
      await service.markMade('negroni', new Date(2026, 10, 29));
      await service.setPhoto('negroni', 'negroni-1.jpeg');

      expect(service.backupData()).toEqual({
        availableIngredientIds: ['gin'],
        favouriteCocktailIds: ['negroni'],
        shoppingListIds: ['campari'],
        cocktailNotes: { negroni: 'note' },
        cocktailMade: { negroni: { count: 1, last: '2026-11-29' } },
      });
    });

    it('restores a backup, replaces the current data and saves it', async () => {
      const service = await createService();
      await service.toggleIngredient('vodka');
      await service.setPhoto('negroni', 'negroni-1.jpeg');

      await service.restore({
        availableIngredientIds: ['gin', 'campari', 'unknown'],
        favouriteCocktailIds: ['negroni', 'unknown'],
        shoppingListIds: ['lime'],
        cocktailNotes: { negroni: 'note' },
        cocktailMade: { negroni: { count: 2, last: '2026-11-01' } },
      });

      expect(service.availableIngredientIds()).toEqual(['gin', 'campari']);
      expect(service.favouriteCocktailIds()).toEqual(['negroni']);
      expect(service.shoppingListIds()).toEqual(['lime']);
      expect(service.cocktailNotes()).toEqual({ negroni: 'note' });
      expect(service.cocktailMade()).toEqual({ negroni: { count: 2, last: '2026-11-01' } });
      expect(service.cocktailPhotos()).toEqual({ negroni: 'negroni-1.jpeg' });
      expect(await stored('availableIngredientIds')).toEqual(['gin', 'campari']);
      expect(await stored('shoppingListIds')).toEqual(['lime']);
    });

    it('survives a round trip', async () => {
      const service = await createService();
      await service.toggleIngredient('gin');
      await service.toggleShopping('campari');
      const exported = JSON.parse(JSON.stringify(service.backupData()));

      await service.resetAll();
      expect(service.availableIngredientIds()).toEqual([]);

      await service.restore(exported);
      expect(service.backupData()).toEqual(exported);
    });

    it('treats anything that is not an object as an empty backup', async () => {
      const service = await createService();
      await service.toggleIngredient('gin');

      await service.restore('not a backup');
      expect(service.availableIngredientIds()).toEqual([]);

      await service.toggleIngredient('gin');
      await service.restore(null);
      expect(service.availableIngredientIds()).toEqual([]);
    });
  });

  describe('resetAll', () => {
    it('deletes everything but the photos and saves the empty state', async () => {
      const service = await createService();
      await service.toggleIngredient('gin');
      await service.toggleFavourite('negroni');
      await service.toggleShopping('campari');
      await service.setNote('negroni', 'note');
      await service.markMade('negroni');
      await service.setPhoto('negroni', 'negroni-1.jpeg');

      await service.resetAll();

      expect(service.backupData()).toEqual({
        availableIngredientIds: [],
        favouriteCocktailIds: [],
        shoppingListIds: [],
        cocktailNotes: {},
        cocktailMade: {},
      });
      expect(service.cocktailPhotos()).toEqual({ negroni: 'negroni-1.jpeg' });
      expect(await stored('availableIngredientIds')).toEqual([]);
    });
  });
});
