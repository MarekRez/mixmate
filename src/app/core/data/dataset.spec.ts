import cocktailsJson from '../../../assets/data/cocktails.json';
import ingredientsJson from '../../../assets/data/ingredients.json';
import { Cocktail, PreparationMethod } from '../models/cocktail';
import { Ingredient, IngredientCategory } from '../models/ingredient';

// The JSON files are the source of truth, and TypeScript cannot check their
// contents (e.g. that a string is a valid method). These tests do that.
const ingredients = ingredientsJson as Ingredient[];
const cocktails = cocktailsJson as Cocktail[];

const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const CATEGORIES: readonly IngredientCategory[] = [
  'spirits',
  'liqueurs',
  'juices',
  'syrups',
  'bitters',
  'fruit-and-herbs',
  'mixers',
  'other',
];
const METHODS: readonly PreparationMethod[] = ['shake', 'stir', 'build', 'blend'];

// Step 13 widened the catalogue beyond the IBA list, and step 14 removed some European drinks again
// (Bellini, Rossini, Negroni Sbagliato, Kir, Kir Royale, Kalimotxo, Rusty Nail) and added others. These
// European cocktails (and drinks of European tradition) must stay in it, so that it is not only American
// drinks (SPEC, "Dataset"). The value is the country of origin.
const EUROPEAN_COCKTAILS: Readonly<Record<string, string>> = {
  negroni: 'Italy',
  americano: 'Italy',
  'aperol-spritz': 'Italy',
  garibaldi: 'Italy',
  hugo: 'Italy', // South Tyrol, and Austria
  mimosa: 'France',
  'french-75': 'France',
  sidecar: 'France',
  boulevardier: 'France', // Paris
  'between-the-sheets': 'France', // Paris
  'corpse-reviver-2': 'United Kingdom', // Savoy Cocktail Book, London
  'gin-and-tonic': 'United Kingdom',
  'white-lady': 'United Kingdom',
  'pimms-cup': 'United Kingdom',
  bramble: 'United Kingdom',
  'hanky-panky': 'United Kingdom',
  vesper: 'United Kingdom',
  'blood-and-sand': 'United Kingdom', // Scotch whisky, Savoy Cocktail Book (London)
  'pornstar-martini': 'United Kingdom', // London, 2002
  'irish-coffee': 'Ireland',
  'gin-basil-smash': 'Germany',
  'wine-spritzer': 'Austria', // and Hungary and Central Europe
  'becherovka-tonic': 'Czech Republic',
  'tinto-de-verano': 'Spain',
  sangria: 'Spain',
};

// Step 14: the ingredients and cocktails the author does not want in the catalogue.
const REMOVED_INGREDIENT_IDS: readonly string[] = [
  'cachaca',
  'creme-de-cassis',
  'drambuie',
  'peach-puree', // only Bellini and Rossini used it
  'coffee-liqueur', // renamed to kahlua
];
const REMOVED_COCKTAIL_IDS: readonly string[] = [
  'caipirinha', // needed cachaca
  'kir', // needed creme-de-cassis
  'kir-royale', // needed creme-de-cassis
  'rusty-nail', // needed drambuie
  'bellini',
  'rossini',
  'negroni-sbagliato',
  'kalimotxo',
];
// Step 14: the fruit drinks, with egg white where the drink has it, that were added.
const ADDED_COCKTAIL_IDS: readonly string[] = [
  'blueberry-whiskey-sour',
  'clover-club',
  'pornstar-martini',
  'new-york-sour',
  'strawberry-daiquiri',
  'lemon-drop-martini',
  'jungle-bird',
  'sangria',
];
// The non-alcoholic drinks (mocktails) that were added so that the app can offer a "no alcohol" filter.
const MOCKTAIL_IDS: readonly string[] = [
  'virgin-mojito',
  'shirley-temple',
  'roy-rogers',
  'arnold-palmer',
  'virgin-colada',
  'diabolo-menthe',
];
// Ingredients that were added for the mocktails, with the category each belongs to.
const MOCKTAIL_INGREDIENT_CATEGORIES: Readonly<Record<string, IngredientCategory>> = {
  'ginger-ale': 'mixers',
  'iced-tea': 'mixers',
  'mint-syrup': 'syrups',
};
// Coffee bitters are only an optional extra of the Espresso Martini (the author's recipe), so the user can
// mark them, but they never change what can be made. This is the only ingredient that may be optional everywhere.
const OPTIONAL_ONLY_INGREDIENT_IDS: readonly string[] = ['coffee-bitters'];

const ingredientIds = new Set(ingredients.map((ingredient) => ingredient.id));
const stapleIds = new Set(ingredients.filter((ingredient) => ingredient.staple).map((ingredient) => ingredient.id));

/** Names of the cocktails for which `isBad` is true, so a failure says which recipe is wrong. */
function cocktailsWhere(isBad: (cocktail: Cocktail) => boolean): string[] {
  return cocktails.filter(isBad).map((cocktail) => cocktail.id);
}

describe('ingredients.json', () => {
  it('has unique kebab-case ids', () => {
    const ids = ingredients.map((ingredient) => ingredient.id);

    expect(ids.filter((id) => !KEBAB_CASE.test(id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every ingredient a name and a known category', () => {
    const invalid = ingredients
      .filter((ingredient) => !ingredient.name.trim() || !CATEGORIES.includes(ingredient.category))
      .map((ingredient) => ingredient.id);

    expect(invalid).toEqual([]);
  });

  it('has unique names, ignoring case', () => {
    const names = ingredients.map((ingredient) => ingredient.name.trim().toLowerCase());

    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
  });

  it('marks exactly ice and water as staples', () => {
    expect([...stapleIds].sort()).toEqual(['ice', 'water']);
  });

  it('gives alcohol by volume only as a number from 1 to 100, and to every spirit and liqueur', () => {
    for (const ingredient of ingredients) {
      if (ingredient.abv !== undefined) {
        expect(ingredient.abv, ingredient.id).toBeGreaterThan(0);
        expect(ingredient.abv, ingredient.id).toBeLessThanOrEqual(100);
      }
    }
    const withoutAbv = ingredients
      .filter((ingredient) => ['spirits', 'liqueurs', 'bitters'].includes(ingredient.category))
      .filter((ingredient) => ingredient.abv === undefined)
      .map((ingredient) => ingredient.id);
    expect(withoutAbv).toEqual([]);
  });

  it('no longer has the ingredients the author removed in step 14', () => {
    expect(REMOVED_INGREDIENT_IDS.filter((id) => ingredientIds.has(id))).toEqual([]);
  });

  it('has Kahlua instead of the generic coffee liqueur', () => {
    const kahlua = ingredients.find((i) => i.id === 'kahlua');

    expect(kahlua).toMatchObject({ id: 'kahlua', name: 'Kahlúa', category: 'liqueurs' });
    expect(ingredientIds.has('coffee-liqueur')).toBe(false);
    // Black Russian, White Russian and Espresso Martini used the coffee liqueur before, and now use Kahlua.
    const users = cocktails.filter((c) => c.ingredients.some((i) => i.ingredientId === 'kahlua')).map((c) => c.id);
    expect(users.sort()).toEqual(['black-russian', 'espresso-martini', 'white-russian']);
  });

  it('has the ingredients of the new fruit drinks, each in the right category', () => {
    const categoryOf = (id: string) => ingredients.find((i) => i.id === id)?.category;

    expect(categoryOf('egg-white')).toBe('other');
    expect(categoryOf('vanilla-syrup')).toBe('syrups');
    expect(categoryOf('coffee-bitters')).toBe('bitters');
    expect(['blueberry', 'raspberry', 'passion-fruit', 'strawberry'].map(categoryOf)).toEqual([
      'fruit-and-herbs',
      'fruit-and-herbs',
      'fruit-and-herbs',
      'fruit-and-herbs',
    ]);
  });
});

describe('cocktails.json', () => {
  it('contains at least 30 cocktails', () => {
    expect(cocktails.length).toBeGreaterThanOrEqual(30);
  });

  it('contains about 66 cocktails after the changes of steps 13 and 14 and the six mocktails', () => {
    expect(cocktails.length).toBeGreaterThanOrEqual(64);
    expect(cocktails.length).toBeLessThanOrEqual(68);
  });

  it('contains well-known European cocktails from several countries', () => {
    const ids = new Set(cocktails.map((c) => c.id));
    const europeanIds = Object.keys(EUROPEAN_COCKTAILS);

    expect(europeanIds.filter((id) => !ids.has(id))).toEqual([]);
    expect(europeanIds.length).toBeGreaterThanOrEqual(20);
    expect(new Set(Object.values(EUROPEAN_COCKTAILS)).size).toBeGreaterThanOrEqual(6);
  });

  it('no longer has the cocktails the author removed in step 14', () => {
    const ids = new Set(cocktails.map((c) => c.id));

    expect(REMOVED_COCKTAIL_IDS.filter((id) => ids.has(id))).toEqual([]);
  });

  it('has the fruit drinks added in step 14', () => {
    const ids = new Set(cocktails.map((c) => c.id));

    expect(ADDED_COCKTAIL_IDS.filter((id) => !ids.has(id))).toEqual([]);
  });

  describe('non-alcoholic drinks (mocktails)', () => {
    // A cocktail is alcohol-free when none of its ingredients, optional ones included, has an alcohol by volume.
    const hasAbv = (id: string) => ingredients.find((i) => i.id === id)?.abv !== undefined;
    const alcoholFree = cocktails.filter((c) => !c.ingredients.some((item) => hasAbv(item.ingredientId)));

    it('has at least 5 cocktails without an alcoholic ingredient, for the "no alcohol" filter', () => {
      expect(alcoholFree.length).toBeGreaterThanOrEqual(5);
    });

    it('has the six mocktails, and none of them has an ingredient with an abv', () => {
      const ids = new Set(cocktails.map((c) => c.id));
      const free = new Set(alcoholFree.map((c) => c.id));

      expect(MOCKTAIL_IDS.filter((id) => !ids.has(id))).toEqual([]);
      expect(MOCKTAIL_IDS.filter((id) => !free.has(id))).toEqual([]);
    });

    it('gives no abv to the ingredients that are not alcoholic by nature', () => {
      const wrong = ingredients
        .filter((i) => ['juices', 'syrups', 'mixers', 'fruit-and-herbs'].includes(i.category) && i.abv !== undefined)
        .map((i) => i.id);

      expect(wrong).toEqual([]);
    });

    it('has the new mocktail ingredients in the right category, without an abv', () => {
      for (const [id, category] of Object.entries(MOCKTAIL_INGREDIENT_CATEGORIES)) {
        expect(ingredients.find((i) => i.id === id), id).toEqual(expect.objectContaining({ id, category }));
        expect(hasAbv(id), id).toBe(false);
      }
    });

    it('makes each mocktail from the required ingredients of its documented recipe', () => {
      const requiredIds = (id: string) =>
        (cocktails.find((c) => c.id === id)?.ingredients ?? [])
          .filter((i) => !i.optional && !stapleIds.has(i.ingredientId))
          .map((i) => i.ingredientId)
          .sort();

      expect(requiredIds('shirley-temple')).toEqual(['ginger-ale', 'grenadine']);
      expect(requiredIds('roy-rogers')).toEqual(['cola', 'grenadine']);
      expect(requiredIds('arnold-palmer')).toEqual(['iced-tea', 'lemonade']);
      expect(requiredIds('virgin-mojito')).toEqual(['lime', 'mint', 'soda-water', 'sugar']);
      expect(requiredIds('virgin-colada')).toEqual(['coconut-cream', 'pineapple-juice']);
      expect(requiredIds('diabolo-menthe')).toEqual(['lemonade', 'mint-syrup']);
    });

    it('blends the Virgin Colada and builds the other mocktails in the glass', () => {
      const method = (id: string) => cocktails.find((c) => c.id === id)?.method;

      expect(method('virgin-colada')).toBe('blend');
      expect(MOCKTAIL_IDS.filter((id) => id !== 'virgin-colada').map(method)).toEqual(Array(5).fill('build'));
    });
  });

  it('has unique names, ignoring case', () => {
    const names = cocktails.map((c) => c.name.trim().toLowerCase());

    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
  });

  it('has unique kebab-case ids', () => {
    const ids = cocktails.map((cocktail) => cocktail.id);

    expect(ids.filter((id) => !KEBAB_CASE.test(id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has a name and a valid preparation method', () => {
    expect(cocktailsWhere((c) => !c.name.trim() || !METHODS.includes(c.method))).toEqual([]);
  });

  it('points every image to assets/images/cocktails/<id>.jpg', () => {
    expect(cocktailsWhere((c) => c.image !== `assets/images/cocktails/${c.id}.jpg`)).toEqual([]);
  });

  it('has at least one non-empty instruction step', () => {
    expect(cocktailsWhere((c) => c.instructions.length === 0 || c.instructions.some((step) => !step.trim()))).toEqual([]);
  });

  it('only uses ingredients that exist in ingredients.json', () => {
    const unknown = cocktails.flatMap((c) =>
      c.ingredients.filter((item) => !ingredientIds.has(item.ingredientId)).map((item) => `${c.id}: ${item.ingredientId}`),
    );

    expect(unknown).toEqual([]);
  });

  it('lists each ingredient only once per recipe', () => {
    const ids = (c: Cocktail) => c.ingredients.map((item) => item.ingredientId);

    expect(cocktailsWhere((c) => new Set(ids(c)).size !== ids(c).length)).toEqual([]);
  });

  it('gives every ingredient a unit, and a positive amount when it has one', () => {
    const invalid = (c: Cocktail) =>
      c.ingredients.some((item) => !item.unit.trim() || (item.amount !== undefined && !(item.amount > 0)));

    expect(cocktailsWhere(invalid)).toEqual([]);
  });

  it('needs at least two required, non-staple ingredients', () => {
    // With fewer, the cocktail would always count as "can make" or would be "missing one" for almost every
    // user, and the Discover empty states could not be reached honestly (Pastis had this problem in step 13).
    const real = (c: Cocktail) => c.ingredients.filter((item) => !item.optional && !stapleIds.has(item.ingredientId)).length;

    expect(cocktailsWhere((c) => real(c) < 2)).toEqual([]);
  });

  it('uses a positive preparation time when one is set', () => {
    expect(cocktailsWhere((c) => c.preparationTimeSeconds !== undefined && !(c.preparationTimeSeconds > 0))).toEqual([]);
  });

  it('uses every ingredient in at least one cocktail', () => {
    // An unused ingredient would show up on the Ingredients screen and do nothing.
    const used = new Set(cocktails.flatMap((c) => c.ingredients.map((item) => item.ingredientId)));

    expect(ingredients.map((i) => i.id).filter((id) => !used.has(id))).toEqual([]);
  });

  it('needs every non-staple ingredient as a required ingredient of at least one cocktail', () => {
    // An ingredient that only appears as a garnish could never change what the user can make.
    // The only exception is the explicit list of ingredients that are optional extras by design.
    const required = new Set(cocktails.flatMap((c) => c.ingredients.filter((item) => !item.optional).map((item) => item.ingredientId)));
    const neverRequired = ingredients.filter((i) => !i.staple && !required.has(i.id)).map((i) => i.id);

    expect(neverRequired).toEqual([...OPTIONAL_ONLY_INGREDIENT_IDS]);
  });

  // The author's own recipe (decided in step 14), not the IBA one. The IBA recipe is 50 ml vodka, 30 ml coffee
  // liqueur, 10 ml sugar syrup and one strong espresso. This test pins the author's variant on purpose: Kahlua
  // as the coffee liqueur, vanilla syrup instead of the sugar syrup, and optional coffee bitters.
  describe("the Espresso Martini (the author's variant of the IBA recipe)", () => {
    const espressoMartini = cocktails.find((c) => c.id === 'espresso-martini');

    it('is shaken from vodka, Kahlua, vanilla syrup and espresso', () => {
      const required = Object.fromEntries(
        (espressoMartini?.ingredients ?? []).filter((i) => !i.optional && i.ingredientId !== 'ice').map((i) => [i.ingredientId, i.amount]),
      );

      expect(espressoMartini?.method).toBe('shake');
      expect(required).toEqual({ vodka: 50, kahlua: 30, 'vanilla-syrup': 10, espresso: 30 });
    });

    it('has two dashes of coffee bitters as an optional ingredient, which matching ignores', () => {
      const bitters = espressoMartini?.ingredients.find((i) => i.ingredientId === 'coffee-bitters');

      expect(bitters).toEqual({ ingredientId: 'coffee-bitters', amount: 2, unit: 'dash', optional: true });
    });

    it('does not use the sugar syrup or the generic coffee liqueur any more', () => {
      const ids = (espressoMartini?.ingredients ?? []).map((i) => i.ingredientId);

      expect(ids).not.toContain('simple-syrup');
      expect(ids).not.toContain('coffee-liqueur');
    });

    it('mentions the bitters and the coffee beans in its steps', () => {
      const steps = (espressoMartini?.instructions ?? []).join(' ').toLowerCase();

      expect(steps).toContain('coffee bitters');
      expect(steps).toContain('coffee beans');
    });
  });

  describe('drinks with egg white', () => {
    const withEggWhite = cocktails.filter((c) => c.ingredients.some((i) => i.ingredientId === 'egg-white'));
    const requiredIds = (id: string) =>
      (cocktails.find((c) => c.id === id)?.ingredients ?? [])
        .filter((i) => !i.optional && !stapleIds.has(i.ingredientId))
        .map((i) => i.ingredientId);

    it('uses egg white in the drinks that have it, as a piece', () => {
      const notPiece = (c: Cocktail) => c.ingredients.find((i) => i.ingredientId === 'egg-white')?.unit !== 'piece';

      expect(withEggWhite.map((c) => c.id).sort()).toEqual(['blueberry-whiskey-sour', 'clover-club', 'new-york-sour']);
      expect(cocktailsWhere((c) => withEggWhite.includes(c) && notPiece(c))).toEqual([]);
    });

    it('says in the steps that the egg white is shaken first without ice (dry shake)', () => {
      const mentionsDryShake = (c: Cocktail) => c.instructions.some((step) => step.toLowerCase().includes('without ice'));

      expect(cocktailsWhere((c) => withEggWhite.includes(c) && !mentionsDryShake(c))).toEqual([]);
    });

    it('makes the Blueberry Whiskey Sour from whiskey, lemon, simple syrup, blueberries and egg white', () => {
      expect(requiredIds('blueberry-whiskey-sour').sort()).toEqual(['blueberry', 'egg-white', 'lemon', 'simple-syrup', 'whiskey']);
    });

    it('makes the Clover Club from gin, raspberries, lemon and egg white', () => {
      expect(requiredIds('clover-club')).toEqual(expect.arrayContaining(['gin', 'raspberry', 'lemon', 'egg-white']));
    });

    it('keeps the egg white of the New York Sour optional, as in the IBA recipe (a few drops)', () => {
      expect(requiredIds('new-york-sour')).not.toContain('egg-white');
      expect(requiredIds('new-york-sour')).toContain('red-wine');
    });
  });

  it('makes the Pornstar Martini with vanilla syrup and passion fruit, and a sparkling wine shot on the side', () => {
    const pornstar = cocktails.find((c) => c.id === 'pornstar-martini');
    const required = (pornstar?.ingredients ?? []).filter((i) => !i.optional).map((i) => i.ingredientId);
    const optional = (pornstar?.ingredients ?? []).filter((i) => i.optional).map((i) => i.ingredientId);

    expect(required).toEqual(expect.arrayContaining(['vodka', 'passion-fruit', 'vanilla-syrup', 'lime']));
    expect(optional).toEqual(['sparkling-wine']);
  });
});
