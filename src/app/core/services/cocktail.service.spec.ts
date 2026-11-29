import { TestBed } from '@angular/core/testing';
import cocktailsJson from '../../../assets/data/cocktails.json';
import { Cocktail } from '../models/cocktail';
import { CocktailService } from './cocktail.service';

const dataset = cocktailsJson as Cocktail[];

describe('CocktailService', () => {
  let service: CocktailService;

  beforeEach(() => {
    service = TestBed.inject(CocktailService);
  });

  it('exposes all bundled cocktails', () => {
    expect(service.cocktails()).toEqual(dataset);
    expect(service.cocktails().length).toBeGreaterThanOrEqual(30);
  });

  describe('getById', () => {
    it('returns the cocktail with that id', () => {
      expect(service.getById('negroni')?.name).toBe('Negroni');
    });

    it('returns undefined for an unknown id', () => {
      expect(service.getById('does-not-exist')).toBeUndefined();
    });
  });

  describe('search', () => {
    it('returns the whole catalogue without query and method', () => {
      expect(service.search()).toEqual(dataset);
      expect(service.search('')).toEqual(dataset);
      expect(service.search('   ', null)).toEqual(dataset);
    });

    it('matches a part of the name, case-insensitively (feature 4.3)', () => {
      const ids = service.search('NEGRO').map((c) => c.id);

      expect(ids).toContain('negroni');
      expect(service.search('negro').map((c) => c.id)).toEqual(ids);
    });

    it('ignores surrounding whitespace', () => {
      expect(service.search('  negroni ')).toEqual(service.search('negroni'));
    });

    it('returns an empty list when nothing matches', () => {
      expect(service.search('zzzz')).toEqual([]);
    });

    it('filters by preparation method (feature 4.4)', () => {
      for (const method of ['shake', 'stir', 'build', 'blend'] as const) {
        const result = service.search('', method);

        expect(result).toEqual(dataset.filter((c) => c.method === method));
        expect(result.every((c) => c.method === method)).toBe(true);
      }
      expect(service.search('', 'stir').map((c) => c.id)).toContain('negroni');
    });

    it('combines the query with the method filter', () => {
      expect(service.search('negroni', 'stir').map((c) => c.id)).toContain('negroni');
      expect(service.search('negroni', 'shake')).toEqual([]);
    });

    it('also finds cocktails by the name of an ingredient', () => {
      const ids = service.search('campari').map((c) => c.id);

      expect(ids).toEqual(expect.arrayContaining(['negroni', 'americano', 'boulevardier']));
      for (const id of ids) {
        const cocktail = service.getById(id);
        const campariIn = cocktail?.ingredients.some((item) => item.ingredientId === 'campari');
        expect(campariIn || cocktail?.name.toLowerCase().includes('campari'), id).toBe(true);
      }
    });

    it('lists name matches before ingredient matches', () => {
      const ids = service.search('gin').map((c) => c.id);
      const firstNameMiss = ids.findIndex((id) => !service.getById(id)?.name.toLowerCase().includes('gin'));
      const lastNameHit = ids.map((id) => !!service.getById(id)?.name.toLowerCase().includes('gin')).lastIndexOf(true);

      expect(ids.length).toBeGreaterThan(5);
      expect(firstNameMiss).toBeGreaterThan(lastNameHit);
    });

    it('ignores accents in the query and in the names', () => {
      expect(service.search('pina').map((c) => c.id)).toContain('pina-colada');
      expect(service.search('Piña').map((c) => c.id)).toContain('pina-colada');
      expect(service.search('kahlua').map((c) => c.id)).toContain('espresso-martini');
    });

    it('applies the method filter to ingredient matches too', () => {
      const result = service.search('gin', 'stir');

      expect(result.length).toBeGreaterThan(0);
      expect(result.every((c) => c.method === 'stir')).toBe(true);
    });

    it('shows the whole catalogue again when the filter is cleared', () => {
      expect(service.search('', undefined)).toEqual(dataset);
      expect(service.search('', null)).toEqual(dataset);
    });
  });
});
