import { Ingredient } from '../models/ingredient';
import ingredientsJson from '../../../assets/data/ingredients.json';
import {
  CUSTOM_IMAGE,
  DraftLine,
  RecipeDraft,
  checkIngredient,
  checkRecipe,
  isCustomId,
  newCustomId,
  sanitizeCocktails,
  sanitizeIngredients,
  slugify,
} from './custom-recipes';

const ingredients = ingredientsJson as Ingredient[];
const getIngredient = (id: string): Ingredient | undefined => ingredients.find((ingredient) => ingredient.id === id);

const line = (ingredientId: string, amount = '30', unit = 'ml', optional = false): DraftLine => ({
  ingredientId,
  amount,
  unit,
  optional,
});

function draft(change: Partial<RecipeDraft> = {}): RecipeDraft {
  return {
    name: 'Garden Gin',
    method: 'shake',
    lines: [line('gin', '50'), line('lime', '20')],
    steps: ['Shake with ice.', 'Strain.'],
    ...change,
  };
}

describe('slugify and ids', () => {
  it('lower-cases, drops accents and joins words with one dash', () => {
    expect(slugify('  Piña  Colada!! ')).toBe('pina-colada');
    expect(slugify('Blood & Sand')).toBe('blood-sand');
    expect(slugify('???')).toBe('');
  });

  it('makes an id that starts with my- and is not taken', () => {
    expect(newCustomId('Garden Gin', new Set())).toBe('my-garden-gin');
    expect(newCustomId('Garden Gin', new Set(['my-garden-gin']))).toBe('my-garden-gin-2');
    expect(newCustomId('Garden Gin', new Set(['my-garden-gin', 'my-garden-gin-2']))).toBe('my-garden-gin-3');
    expect(newCustomId('???', new Set())).toBe('my-recipe');
  });

  it('knows ids of the user, and no bundled id looks like one', () => {
    expect(isCustomId('my-garden-gin')).toBe(true);
    expect(isCustomId('negroni')).toBe(false);
    expect(ingredients.some(({ id }) => isCustomId(id))).toBe(false);
  });
});

describe('checkRecipe', () => {
  it('turns a good draft into the parts of a cocktail', () => {
    const result = checkRecipe(
      draft({
        name: '  Garden   Gin ',
        lines: [line('gin', '50'), line('lime', '1,5'), line('ice', '', 'top up'), line('mint', '1', 'sprig', true)],
        steps: [' Shake. ', '', 'Strain.'],
      }),
      getIngredient,
      [],
    );

    expect(result).toEqual({
      ok: true,
      value: {
        name: 'Garden Gin',
        ingredients: [
          { ingredientId: 'gin', unit: 'ml', amount: 50 },
          { ingredientId: 'lime', unit: 'ml', amount: 1.5 },
          { ingredientId: 'ice', unit: 'top up' },
          { ingredientId: 'mint', unit: 'sprig', amount: 1, optional: true },
        ],
        instructions: ['Shake.', 'Strain.'],
      },
    });
  });

  const errorsOf = (change: Partial<RecipeDraft>, taken: string[] = []): string[] => {
    const result = checkRecipe(draft(change), getIngredient, taken);
    return result.ok ? [] : result.errors;
  };

  it('needs a name that is not too long and not used by another cocktail', () => {
    expect(errorsOf({ name: '   ' })).toContain('Give the cocktail a name.');
    expect(errorsOf({ name: 'x'.repeat(61) })[0]).toContain('at most 60');
    expect(errorsOf({ name: 'NEGRONI' }, ['Negroni'])).toContain('A cocktail with this name already exists.');
    expect(errorsOf({ name: 'Piña' }, ['Pina'])).toContain('A cocktail with this name already exists.');
  });

  it('needs at least two ingredients, each chosen, without repeats', () => {
    expect(errorsOf({ lines: [line('gin')] })).toContain('Add at least two ingredients.');
    expect(errorsOf({ lines: [line('gin'), line('')] })[0]).toContain('Choose an ingredient');
    expect(errorsOf({ lines: [line('gin'), line('no-such-thing')] })[0]).toContain('Choose an ingredient');
    expect(errorsOf({ lines: [line('gin'), line('gin')] })[0]).toContain('Gin is there twice');
  });

  it('needs a positive amount for a counted unit, and none for top up or as needed', () => {
    expect(errorsOf({ lines: [line('gin', ''), line('lime')] })[0]).toContain('Enter an amount for Gin');
    expect(errorsOf({ lines: [line('gin', '0'), line('lime')] })[0]).toContain('Enter an amount');
    expect(errorsOf({ lines: [line('gin', '-5'), line('lime')] })[0]).toContain('Enter an amount');
    expect(errorsOf({ lines: [line('gin', 'abc'), line('lime')] })[0]).toContain('Enter an amount');
    expect(errorsOf({ lines: [line('gin', '99999'), line('lime')] })[0]).toContain('Enter an amount');
    expect(errorsOf({ lines: [line('gin', '', 'furlong'), line('lime')] })[0]).toContain('Choose a unit');
    expect(errorsOf({ lines: [line('gin', '', 'as needed'), line('soda-water', '', 'top up')] })).toEqual([]);
  });

  it('needs a required ingredient that is not ice or water', () => {
    expect(errorsOf({ lines: [line('gin', '30', 'ml', true), line('lime', '30', 'ml', true)] })).toContain(
      'At least one ingredient must be required, not optional, and not ice or water.',
    );
    expect(errorsOf({ lines: [line('ice', '', 'as needed'), line('gin', '30', 'ml', true)] }).length).toBe(1);
  });

  it('needs at least one step, and not too many or too long', () => {
    expect(errorsOf({ steps: ['', '  '] })).toContain('Write at least one step.');
    expect(errorsOf({ steps: ['x'.repeat(501)] })[0]).toContain('at most 20 steps');
    expect(errorsOf({ steps: Array.from({ length: 21 }, () => 'Stir.') })[0]).toContain('at most 20 steps');
  });

  it('lists several problems at once', () => {
    expect(errorsOf({ name: '', steps: [''] }).length).toBe(2);
  });
});

describe('checkIngredient', () => {
  const names = ['Gin', 'Lime juice'];

  it('accepts a name with a category and an optional alcohol percentage', () => {
    expect(checkIngredient({ name: ' Elderflower  syrup ', category: 'syrups', abv: '' }, names)).toEqual({
      ok: true,
      value: { name: 'Elderflower syrup', category: 'syrups' },
    });
    expect(checkIngredient({ name: 'Moonshine', category: 'spirits', abv: '45,5' }, names)).toEqual({
      ok: true,
      value: { name: 'Moonshine', category: 'spirits', abv: 45.5 },
    });
    expect(checkIngredient({ name: 'Cola', category: 'mixers', abv: '0' }, names)).toEqual({
      ok: true,
      value: { name: 'Cola', category: 'mixers' },
    });
  });

  it('rejects an empty or long name, a name that exists, and a bad percentage', () => {
    for (const bad of [
      { name: ' ', category: 'other', abv: '' },
      { name: 'x'.repeat(61), category: 'other', abv: '' },
      { name: 'GIN', category: 'spirits', abv: '' },
      { name: 'Rum', category: 'spirits', abv: 'strong' },
      { name: 'Rum', category: 'spirits', abv: '101' },
      { name: 'Rum', category: 'spirits', abv: '-1' },
    ] as const) {
      expect(checkIngredient(bad, names).ok, bad.name).toBe(false);
    }
  });
});

describe('sanitizeIngredients', () => {
  it('keeps good ingredients and drops everything else', () => {
    const result = sanitizeIngredients([
      { id: 'my-a', name: 'A', category: 'spirits', abv: 40 },
      { id: 'my-b', name: 'B', category: 'nonsense' },
      { id: 'negroni', name: 'Not mine', category: 'spirits' },
      { id: 'my-a', name: 'Again', category: 'spirits' },
      { id: 'my-c', name: ' ', category: 'spirits' },
      { id: 'my-d', name: 'D', category: 'juices', abv: 500 },
      'text',
      null,
    ]);

    expect(result).toEqual([
      { id: 'my-a', name: 'A', category: 'spirits', abv: 40, custom: true },
      { id: 'my-d', name: 'D', category: 'juices', custom: true },
    ]);
    expect(sanitizeIngredients('x')).toEqual([]);
    expect(sanitizeIngredients({})).toEqual([]);
  });
});

describe('sanitizeCocktails', () => {
  const known = (id: string): boolean => id === 'gin' || id === 'lime' || id === 'my-a';
  const good = {
    id: 'my-garden-gin',
    name: 'Garden Gin',
    method: 'stir',
    ingredients: [
      { ingredientId: 'gin', amount: 50, unit: 'ml' },
      { ingredientId: 'lime', unit: 'top up', optional: true },
    ],
    instructions: ['Stir.'],
  };

  it('keeps a good cocktail, adds the placeholder image and the custom flag', () => {
    expect(sanitizeCocktails([good], known)).toEqual([{ ...good, image: CUSTOM_IMAGE, custom: true }]);
  });

  it('drops unknown ingredients and bad lines but keeps the cocktail while something is left', () => {
    const result = sanitizeCocktails(
      [
        {
          ...good,
          ingredients: [
            { ingredientId: 'gin', amount: 50, unit: 'ml' },
            { ingredientId: 'vanished', amount: 10, unit: 'ml' },
            { ingredientId: 'lime', unit: 'ml' },
            { ingredientId: 'lime', amount: 10, unit: 'furlong' },
          ],
        },
      ],
      known,
    );

    expect(result[0].ingredients).toEqual([{ ingredientId: 'gin', amount: 50, unit: 'ml' }]);
  });

  it('drops cocktails that are unusable', () => {
    const bad = [
      { ...good, id: 'negroni' },
      { ...good, id: 'my-x', name: '' },
      { ...good, id: 'my-y', method: 'juggle' },
      { ...good, id: 'my-z', ingredients: [] },
      { ...good, id: 'my-w', instructions: [] },
      { ...good, id: 'my-v', instructions: [5, '', 'x'.repeat(501)] },
      { ...good, id: 'my-u', ingredients: [{ ingredientId: 'vanished', amount: 1, unit: 'ml' }] },
      'text',
      null,
      good,
      good,
    ];

    expect(sanitizeCocktails(bad, known).map(({ id }) => id)).toEqual(['my-garden-gin']);
    expect(sanitizeCocktails('x', known)).toEqual([]);
    expect(sanitizeCocktails(undefined, known)).toEqual([]);
  });

  it('keeps at most 100 cocktails', () => {
    const many = Array.from({ length: 120 }, (_, index) => ({ ...good, id: `my-c${index}`, name: `C${index}` }));

    expect(sanitizeCocktails(many, known)).toHaveLength(100);
  });
});
