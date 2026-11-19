import { TestBed } from '@angular/core/testing';
import { Preferences } from '@capacitor/preferences';
import { CocktailMatch } from '../models/cocktail-match';
import { CocktailMatcherService } from './cocktail-matcher.service';
import { CocktailService } from './cocktail.service';
import { UserStateService } from './user-state.service';

function matchFor(service: CocktailMatcherService, cocktailId: string): CocktailMatch {
  const match = service.matches().find((item) => item.cocktail.id === cocktailId);
  if (!match) {
    throw new Error(`No match for ${cocktailId}`);
  }
  return match;
}

describe('CocktailMatcherService', () => {
  let service: CocktailMatcherService;
  let userState: UserStateService;

  beforeEach(async () => {
    await Preferences.clear();
    service = TestBed.inject(CocktailMatcherService);
    userState = TestBed.inject(UserStateService);
    await userState.ready;
  });

  it('has one match for every cocktail in the catalogue', () => {
    const cocktails = TestBed.inject(CocktailService).cocktails();

    expect(service.matches().map((match) => match.cocktail)).toEqual(cocktails);
  });

  it('ignores staple and optional ingredients when nothing is available', () => {
    const negroni = matchFor(service, 'negroni');

    expect(negroni.status).toBe('missing-many');
    expect(negroni.missingIngredientIds).toEqual(['gin', 'campari', 'sweet-vermouth']);
  });

  it('recalculates when the available ingredients change', async () => {
    await userState.toggleIngredient('gin');
    await userState.toggleIngredient('campari');

    const negroni = matchFor(service, 'negroni');
    expect(negroni.status).toBe('missing-one');
    expect(negroni.missingIngredientIds).toEqual(['sweet-vermouth']);

    await userState.toggleIngredient('sweet-vermouth');
    expect(matchFor(service, 'negroni').status).toBe('can-make');
    expect(matchFor(service, 'negroni').missingIngredientIds).toEqual([]);

    await userState.toggleIngredient('campari');
    expect(matchFor(service, 'negroni').status).toBe('missing-one');
  });

  describe('canMake, missingOne and getMatch', () => {
    const isSortedByName = (matches: CocktailMatch[]): boolean => {
      const names = matches.map((match) => match.cocktail.name);
      return names.every((name, index) => index === 0 || names[index - 1].localeCompare(name) <= 0);
    };

    it('are empty when nothing is available', () => {
      expect(service.canMake()).toEqual([]);
      expect(service.missingOne()).toEqual([]);
    });

    it('hold exactly the matches with the status can-make and missing-one', async () => {
      for (const id of ['gin', 'campari', 'sweet-vermouth', 'vodka', 'lime']) {
        await userState.toggleIngredient(id);
      }

      const all = service.matches();
      expect(service.canMake().length).toBeGreaterThan(0);
      expect(service.missingOne().length).toBeGreaterThan(0);
      expect(service.canMake().every((match) => match.status === 'can-make')).toBe(true);
      expect(service.missingOne().every((match) => match.status === 'missing-one')).toBe(true);
      expect(service.canMake().length).toBe(all.filter((match) => match.status === 'can-make').length);
      expect(service.missingOne().length).toBe(all.filter((match) => match.status === 'missing-one').length);
      expect(service.canMake().map((match) => match.cocktail.id)).toContain('negroni');
    });

    it('are sorted by cocktail name from A to Z', async () => {
      for (const id of ['gin', 'campari', 'sweet-vermouth', 'vodka', 'lime', 'lemon', 'simple-syrup', 'soda-water']) {
        await userState.toggleIngredient(id);
      }

      expect(isSortedByName(service.canMake())).toBe(true);
      expect(isSortedByName(service.missingOne())).toBe(true);
      expect(service.canMake().length).toBeGreaterThan(1);
      expect(service.missingOne().length).toBeGreaterThan(1);
    });

    it('are recalculated when the available ingredients change', async () => {
      await userState.toggleIngredient('gin');
      await userState.toggleIngredient('campari');
      expect(service.missingOne().map((match) => match.cocktail.id)).toContain('negroni');
      expect(service.canMake().map((match) => match.cocktail.id)).not.toContain('negroni');

      await userState.toggleIngredient('sweet-vermouth');
      expect(service.canMake().map((match) => match.cocktail.id)).toContain('negroni');
      expect(service.missingOne().map((match) => match.cocktail.id)).not.toContain('negroni');
    });

    it('getMatch returns the match of one cocktail', async () => {
      await userState.toggleIngredient('gin');
      await userState.toggleIngredient('campari');

      const match = service.getMatch('negroni');

      expect(match?.cocktail.id).toBe('negroni');
      expect(match?.status).toBe('missing-one');
      expect(match?.missingIngredientIds).toEqual(['sweet-vermouth']);
    });

    it('getMatch returns undefined for an unknown cocktail id', () => {
      expect(service.getMatch('does-not-exist')).toBeUndefined();
    });
  });
});
