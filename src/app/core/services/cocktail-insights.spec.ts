import cocktailsJson from '../../../assets/data/cocktails.json';
import ingredientsJson from '../../../assets/data/ingredients.json';
import { Cocktail } from '../models/cocktail';
import { CocktailMatch } from '../models/cocktail-match';
import { Ingredient } from '../models/ingredient';
import {
  cocktailOfTheDay,
  dayKey,
  estimateStrength,
  isNonAlcoholic,
  similarCocktails,
  suggestPurchases,
} from './cocktail-insights';

const cocktails = cocktailsJson as Cocktail[];
const ingredients = ingredientsJson as Ingredient[];
const getIngredient = (id: string) => ingredients.find((ingredient) => ingredient.id === id);
const stapleIds = new Set(ingredients.filter((ingredient) => ingredient.staple).map((ingredient) => ingredient.id));
const byId = (id: string): Cocktail => {
  const found = cocktails.find((cocktail) => cocktail.id === id);
  if (!found) {
    throw new Error(`${id} is missing in the dataset`);
  }
  return found;
};

describe('estimateStrength', () => {
  it('works out a Negroni by hand', () => {
    // 30 ml gin (40 %) + 30 ml Campari (25 %) + 30 ml vermouth (16 %) = 12 + 7.5 + 4.8 = 24.3 ml alcohol.
    // 90 ml stirred with a factor of 1.2 = 108 ml, so 24.3 / 108 = 22.5 %.
    const strength = estimateStrength(byId('negroni'), getIngredient);

    expect(strength.alcoholMl).toBeCloseTo(24.3, 5);
    expect(strength.abv).toBeCloseTo(22.5, 1);
    expect(strength.standardDrinks).toBeCloseTo((24.3 * 0.789) / 10, 5);
    expect(strength.label).toBe('strong');
  });

  it('counts only required ingredients', () => {
    const withGarnish: Cocktail = {
      ...byId('negroni'),
      ingredients: [...byId('negroni').ingredients, { ingredientId: 'gin', amount: 100, unit: 'ml', optional: true }],
    };

    expect(estimateStrength(withGarnish, getIngredient).alcoholMl).toBeCloseTo(24.3, 5);
  });

  it('gives a long drink a lower strength than a short one', () => {
    const gt = estimateStrength(byId('gin-and-tonic'), getIngredient);
    const martini = estimateStrength(byId('dry-martini'), getIngredient);

    expect(gt.abv).toBeLessThan(martini.abv);
  });

  it('is zero without alcohol', () => {
    const virgin: Cocktail = {
      ...byId('mojito'),
      ingredients: byId('mojito').ingredients.filter((item) => item.ingredientId !== 'rum'),
    };
    const strength = estimateStrength(virgin, getIngredient);

    expect(strength).toMatchObject({ abv: 0, alcoholMl: 0, standardDrinks: 0, label: 'non-alcoholic' });
  });

  it('classes drinks from light to strong', () => {
    expect(estimateStrength(byId('aperol-spritz'), getIngredient).label).toBe('light');
    expect(estimateStrength(byId('mojito'), getIngredient).label).toBe('medium');
    expect(estimateStrength(byId('manhattan'), getIngredient).label).toBe('strong');
  });

  it('never gives a negative or impossible value for any cocktail', () => {
    for (const cocktail of cocktails) {
      const { abv, alcoholMl, standardDrinks } = estimateStrength(cocktail, getIngredient);
      expect(abv, cocktail.id).toBeGreaterThanOrEqual(0);
      expect(abv, cocktail.id).toBeLessThan(45);
      expect(alcoholMl, cocktail.id).toBeGreaterThanOrEqual(0);
      expect(standardDrinks, cocktail.id).toBeLessThan(5);
    }
  });
});

describe('isNonAlcoholic', () => {
  it('is false for a cocktail with an alcoholic ingredient', () => {
    expect(isNonAlcoholic(byId('negroni'), getIngredient)).toBe(false);
  });

  it('is true when no ingredient has alcohol', () => {
    const lemonade: Cocktail = {
      ...byId('mojito'),
      ingredients: [
        { ingredientId: 'lemon', amount: 30, unit: 'ml' },
        { ingredientId: 'soda-water', unit: 'top up' },
      ],
    };

    expect(isNonAlcoholic(lemonade, getIngredient)).toBe(true);
  });
});

describe('suggestPurchases', () => {
  const match = (id: string, missing: string): CocktailMatch => ({
    cocktail: byId(id),
    missingIngredientIds: [missing],
    status: 'missing-one',
  });

  it('groups the cocktails by the one missing ingredient, most cocktails first', () => {
    const suggestions = suggestPurchases([
      match('negroni', 'sweet-vermouth'),
      match('manhattan', 'sweet-vermouth'),
      match('daiquiri', 'lime'),
    ]);

    expect(suggestions.map((s) => s.ingredientId)).toEqual(['sweet-vermouth', 'lime']);
    expect(suggestions[0].cocktails.map((c) => c.id)).toEqual(['negroni', 'manhattan']);
    expect(suggestions[1].cocktails.map((c) => c.id)).toEqual(['daiquiri']);
  });

  it('breaks ties by ingredient id and gives nothing for no matches', () => {
    const tied = suggestPurchases([match('daiquiri', 'lime'), match('negroni', 'campari')]);

    expect(tied.map((s) => s.ingredientId)).toEqual(['campari', 'lime']);
    expect(suggestPurchases([])).toEqual([]);
  });
});

describe('similarCocktails', () => {
  it('finds drinks with overlapping ingredients and never the cocktail itself', () => {
    const similar = similarCocktails(byId('negroni'), cocktails, stapleIds);

    expect(similar.length).toBeGreaterThan(0);
    expect(similar.map((c) => c.id)).not.toContain('negroni');
    expect(similar.map((c) => c.id)).toContain('boulevardier');
  });

  it('respects the limit and returns the most similar first', () => {
    const similar = similarCocktails(byId('negroni'), cocktails, stapleIds, 2);

    expect(similar).toHaveLength(2);
    expect(['boulevardier', 'americano']).toContain(similar[0].id);
  });

  it('gives nothing when no ingredient is shared', () => {
    const lonely: Cocktail = {
      ...byId('negroni'),
      id: 'lonely',
      ingredients: [
        { ingredientId: 'absinthe', amount: 10, unit: 'ml' },
        { ingredientId: 'fernet', amount: 10, unit: 'ml' },
      ],
    };
    const others = cocktails.filter(
      (c) => !c.ingredients.some((i) => ['absinthe', 'fernet'].includes(i.ingredientId)),
    );

    expect(similarCocktails(lonely, others, stapleIds)).toEqual([]);
  });
});

describe('cocktailOfTheDay', () => {
  it('formats the day as YYYY-MM-DD', () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 10, 29, 23, 59))).toBe('2026-11-29');
  });

  it('gives the same drink all day and does not depend on the order of the list', () => {
    const morning = cocktailOfTheDay(cocktails, new Date(2026, 10, 29, 6, 0));
    const night = cocktailOfTheDay([...cocktails].reverse(), new Date(2026, 10, 29, 23, 0));

    expect(morning).toBeDefined();
    expect(night?.id).toBe(morning?.id);
  });

  it('changes over the days', () => {
    const ids = new Set<string>();
    for (let day = 1; day <= 20; day++) {
      ids.add(cocktailOfTheDay(cocktails, new Date(2026, 10, day))?.id ?? '');
    }

    expect(ids.size).toBeGreaterThan(8);
  });

  it('gives nothing for an empty list', () => {
    expect(cocktailOfTheDay([], new Date())).toBeUndefined();
  });
});
