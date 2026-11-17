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
});
