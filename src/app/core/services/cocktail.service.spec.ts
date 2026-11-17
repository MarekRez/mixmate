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

    it('shows the whole catalogue again when the filter is cleared', () => {
      expect(service.search('', undefined)).toEqual(dataset);
      expect(service.search('', null)).toEqual(dataset);
    });
  });
});
