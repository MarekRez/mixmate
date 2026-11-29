import { TestBed } from '@angular/core/testing';
import ingredientsJson from '../../../assets/data/ingredients.json';
import { Ingredient } from '../models/ingredient';
import { IngredientService } from './ingredient.service';

const dataset = ingredientsJson as Ingredient[];

describe('IngredientService', () => {
  let service: IngredientService;

  beforeEach(() => {
    service = TestBed.inject(IngredientService);
  });

  it('exposes all bundled ingredients, staples included', () => {
    expect(service.ingredients()).toEqual(dataset);
  });

  describe('getById', () => {
    it('returns the ingredient with that id', () => {
      expect(service.getById('gin')?.name).toBe('Gin');
    });

    it('also finds staples', () => {
      expect(service.getById('ice')?.staple).toBe(true);
    });

    it('returns undefined for an unknown id', () => {
      expect(service.getById('does-not-exist')).toBeUndefined();
    });
  });

  describe('listByCategory', () => {
    it('lists every non-staple ingredient exactly once', () => {
      const listed = service.listByCategory().flatMap((group) => group.ingredients);
      const expected = dataset.filter((ingredient) => !ingredient.staple);

      expect(listed.map((i) => i.id).sort()).toEqual(expected.map((i) => i.id).sort());
    });

    it('never lists staples (feature 1.2)', () => {
      const listed = service.listByCategory().flatMap((group) => group.ingredients);

      expect(listed.filter((ingredient) => ingredient.staple)).toEqual([]);
    });

    it('puts every ingredient in the group of its own category', () => {
      for (const group of service.listByCategory()) {
        expect(group.ingredients.every((i) => i.category === group.category)).toBe(true);
      }
    });

    it('orders the groups as in the SPEC and omits empty ones', () => {
      const order = ['spirits', 'liqueurs', 'juices', 'syrups', 'bitters', 'fruit-and-herbs', 'mixers', 'other'];
      const categories = service.listByCategory().map((group) => group.category);

      expect(categories).toEqual(order.filter((category) => categories.includes(category as never)));
      expect(service.listByCategory().every((group) => group.ingredients.length > 0)).toBe(true);
    });

    it('applies the search query and drops groups without a match', () => {
      const groups = service.listByCategory('gin');

      expect(groups.length).toBeGreaterThan(0);
      for (const group of groups) {
        expect(group.ingredients.every((i) => i.name.toLowerCase().includes('gin'))).toBe(true);
      }
    });

    it('returns no groups when nothing matches', () => {
      expect(service.listByCategory('zzzz')).toEqual([]);
    });
  });

  describe('search', () => {
    it('is case-insensitive', () => {
      expect(service.search('GIN').map((i) => i.id)).toEqual(service.search('gin').map((i) => i.id));
      expect(service.search('gin').map((i) => i.id)).toContain('gin');
    });

    it('matches a part of the name', () => {
      expect(service.search('verm').map((i) => i.id)).toContain('sweet-vermouth');
    });

    it('ignores accents', () => {
      expect(service.search('kahlua').map((i) => i.id)).toEqual(['kahlua']);
      expect(service.search('Kahlúa').map((i) => i.id)).toEqual(['kahlua']);
      expect(service.search('creme').map((i) => i.id)).toContain('creme-de-mure');
    });

    it('ignores surrounding whitespace', () => {
      expect(service.search('  gin  ')).toEqual(service.search('gin'));
    });

    it('returns all non-staple ingredients for an empty query', () => {
      const nonStaple = dataset.filter((ingredient) => !ingredient.staple);

      expect(service.search('')).toEqual(nonStaple);
      expect(service.search('   ')).toEqual(nonStaple);
    });

    it('does not return staples, even when the name matches', () => {
      // Other names contain these letters too (e.g. "juice"), so only staples are checked.
      expect(service.search('ice').filter((ingredient) => ingredient.staple)).toEqual([]);
      expect(service.search('water').filter((ingredient) => ingredient.staple)).toEqual([]);
      expect(service.search('ice').map((ingredient) => ingredient.id)).not.toContain('ice');
    });

    it('returns an empty list when nothing matches', () => {
      expect(service.search('zzzz')).toEqual([]);
    });
  });
});
