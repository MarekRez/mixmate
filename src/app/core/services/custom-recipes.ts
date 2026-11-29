import { Cocktail, PreparationMethod, RecipeIngredient } from '../models/cocktail';
import { Ingredient, IngredientCategory } from '../models/ingredient';
import { normalizeText } from '../text';

/** Pure rules for the recipes the user writes (DESIGN.md, section 17). No Angular, so they are easy to test. */

export const METHODS: readonly PreparationMethod[] = ['shake', 'stir', 'build', 'blend'];
export const CATEGORIES: readonly IngredientCategory[] = [
  'spirits',
  'liqueurs',
  'juices',
  'syrups',
  'bitters',
  'fruit-and-herbs',
  'mixers',
  'other',
];

/** Units that need an amount ("30 ml", "2 dash"). */
export const COUNTED_UNITS: readonly string[] = [
  'ml',
  'tsp',
  'dash',
  'splash',
  'piece',
  'slice',
  'wedge',
  'twist',
  'leaf',
  'sprig',
];
/** Units without an amount: the recipe only says "top up" or "as needed". */
export const FREE_UNITS: readonly string[] = ['top up', 'as needed'];
export const UNITS: readonly string[] = [...COUNTED_UNITS, ...FREE_UNITS];

export const MAX_COCKTAILS = 100;
export const MAX_INGREDIENTS = 100;
export const MAX_NAME_LENGTH = 60;
export const MAX_LINES = 20;
export const MAX_STEPS = 20;
export const MAX_STEP_LENGTH = 500;
export const MAX_AMOUNT = 5000;

/** Every id of something the user made starts with this, so it can never clash with the bundled data. */
export const CUSTOM_ID_PREFIX = 'my-';

/** The image of every recipe of the user. */
export const CUSTOM_IMAGE = 'assets/images/custom-cocktail.svg';

/** What the user fills in for one ingredient of a recipe. The amount is text, as typed. */
export interface DraftLine {
  ingredientId: string;
  amount: string;
  unit: string;
  optional: boolean;
}

export interface RecipeDraft {
  name: string;
  method: PreparationMethod;
  lines: DraftLine[];
  steps: string[];
}

export interface IngredientDraft {
  name: string;
  category: IngredientCategory;
  /** Alcohol by volume in percent, as typed. Empty for no alcohol. */
  abv: string;
}

export type Checked<T> = { ok: true; value: T } | { ok: false; errors: string[] };

/** Lower case, without accents; every run of characters that are not letters or digits becomes one dash. */
export function slugify(text: string): string {
  return normalizeText(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** A new id for something the user made: `my-` and the slug of the name, with a number when it is taken. */
export function newCustomId(name: string, taken: ReadonlySet<string>): string {
  const base = `${CUSTOM_ID_PREFIX}${slugify(name).slice(0, 40) || 'recipe'}`;
  let id = base;
  for (let number = 2; taken.has(id); number++) {
    id = `${base}-${number}`;
  }
  return id;
}

export function isCustomId(id: string): boolean {
  return id.startsWith(CUSTOM_ID_PREFIX);
}

function toAmount(text: string): number | undefined {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(value) ? value : undefined;
}

/**
 * Checks what the user wrote and turns it into the parts of a cocktail. `takenNames` are the names of the other
 * cocktails, which the new name must not repeat (ignoring case and accents).
 */
export function checkRecipe(
  draft: RecipeDraft,
  getIngredient: (id: string) => Ingredient | undefined,
  takenNames: readonly string[],
): Checked<{ name: string; ingredients: RecipeIngredient[]; instructions: string[] }> {
  const errors: string[] = [];
  const name = draft.name.trim().replace(/\s+/g, ' ');
  if (name === '') {
    errors.push('Give the cocktail a name.');
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.push(`The name can have at most ${MAX_NAME_LENGTH} characters.`);
  } else if (takenNames.some((taken) => normalizeText(taken) === normalizeText(name))) {
    errors.push('A cocktail with this name already exists.');
  }

  const ingredients: RecipeIngredient[] = [];
  const seen = new Set<string>();
  let required = 0;
  for (const line of draft.lines) {
    const ingredient = getIngredient(line.ingredientId);
    if (!ingredient) {
      errors.push('Choose an ingredient on every line, or remove the empty line.');
      break;
    }
    if (seen.has(ingredient.id)) {
      errors.push(`${ingredient.name} is there twice. Use one line for it.`);
      break;
    }
    seen.add(ingredient.id);
    if (!UNITS.includes(line.unit)) {
      errors.push(`Choose a unit for ${ingredient.name}.`);
      break;
    }
    const item: RecipeIngredient = { ingredientId: ingredient.id, unit: line.unit };
    if (COUNTED_UNITS.includes(line.unit)) {
      const amount = toAmount(line.amount);
      if (amount === undefined || amount <= 0 || amount > MAX_AMOUNT) {
        errors.push(`Enter an amount for ${ingredient.name}, more than 0.`);
        break;
      }
      item.amount = amount;
    }
    if (line.optional) {
      item.optional = true;
    } else if (!ingredient.staple) {
      required++;
    }
    ingredients.push(item);
  }
  if (ingredients.length < 2 && errors.length === 0) {
    errors.push('Add at least two ingredients.');
  }
  if (ingredients.length > MAX_LINES) {
    errors.push(`A recipe can have at most ${MAX_LINES} ingredients.`);
  }
  if (required === 0 && ingredients.length >= 2 && errors.length === 0) {
    errors.push('At least one ingredient must be required, not optional, and not ice or water.');
  }

  const instructions = draft.steps.map((step) => step.trim()).filter((step) => step !== '');
  if (instructions.length === 0) {
    errors.push('Write at least one step.');
  } else if (instructions.length > MAX_STEPS || instructions.some((step) => step.length > MAX_STEP_LENGTH)) {
    errors.push(`A recipe can have at most ${MAX_STEPS} steps of ${MAX_STEP_LENGTH} characters.`);
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: { name, ingredients, instructions } };
}

/** Checks a new ingredient of the user. `takenNames` are the names of all existing ingredients. */
export function checkIngredient(
  draft: IngredientDraft,
  takenNames: readonly string[],
): Checked<{ name: string; category: IngredientCategory; abv?: number }> {
  const name = draft.name.trim().replace(/\s+/g, ' ');
  if (name === '' || name.length > MAX_NAME_LENGTH) {
    return { ok: false, errors: [`Give the ingredient a name of 1 to ${MAX_NAME_LENGTH} characters.`] };
  }
  if (takenNames.some((taken) => normalizeText(taken) === normalizeText(name))) {
    return { ok: false, errors: ['An ingredient with this name already exists. Choose it from the list.'] };
  }
  let abv: number | undefined;
  if (draft.abv.trim() !== '') {
    abv = toAmount(draft.abv);
    if (abv === undefined || abv < 0 || abv > 100) {
      return { ok: false, errors: ['Alcohol must be a number from 0 to 100.'] };
    }
  }
  const value: { name: string; category: IngredientCategory; abv?: number } = { name, category: draft.category };
  if (abv !== undefined && abv > 0) {
    value.abv = abv;
  }
  return { ok: true, value };
}

function isRecord(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw);
}

function isText(raw: unknown, max: number): raw is string {
  return typeof raw === 'string' && raw.trim() !== '' && raw.length <= max;
}

/** The ingredients of the user from stored or restored data. Anything unusable is dropped. */
export function sanitizeIngredients(raw: unknown): Ingredient[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const result: Ingredient[] = [];
  const ids = new Set<string>();
  for (const entry of raw) {
    if (!isRecord(entry) || !isText(entry['id'], 80) || !isText(entry['name'], MAX_NAME_LENGTH)) {
      continue;
    }
    const id = entry['id'];
    const category = CATEGORIES.find((candidate) => candidate === entry['category']);
    if (!isCustomId(id) || ids.has(id) || !category || result.length >= MAX_INGREDIENTS) {
      continue;
    }
    ids.add(id);
    const ingredient: Ingredient = { id, name: entry['name'].trim(), category, custom: true };
    const abv = entry['abv'];
    if (typeof abv === 'number' && Number.isFinite(abv) && abv > 0 && abv <= 100) {
      ingredient.abv = abv;
    }
    result.push(ingredient);
  }
  return result;
}

/** The cocktails of the user from stored or restored data. A cocktail with an unknown ingredient is dropped. */
export function sanitizeCocktails(raw: unknown, isIngredient: (id: string) => boolean): Cocktail[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const result: Cocktail[] = [];
  const ids = new Set<string>();
  for (const entry of raw) {
    if (!isRecord(entry) || !isText(entry['id'], 80) || !isText(entry['name'], MAX_NAME_LENGTH)) {
      continue;
    }
    const id = entry['id'];
    const method = METHODS.find((candidate) => candidate === entry['method']);
    const lines = Array.isArray(entry['ingredients']) ? entry['ingredients'] : [];
    const steps = Array.isArray(entry['instructions']) ? entry['instructions'] : [];
    if (!isCustomId(id) || ids.has(id) || !method || result.length >= MAX_COCKTAILS) {
      continue;
    }
    const ingredients: RecipeIngredient[] = [];
    for (const line of lines.slice(0, MAX_LINES)) {
      if (!isRecord(line) || typeof line['ingredientId'] !== 'string' || !isIngredient(line['ingredientId'])) {
        continue;
      }
      const unit = UNITS.find((candidate) => candidate === line['unit']);
      const amount = line['amount'];
      if (!unit) {
        continue;
      }
      const item: RecipeIngredient = { ingredientId: line['ingredientId'], unit };
      if (COUNTED_UNITS.includes(unit)) {
        if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) {
          continue;
        }
        item.amount = amount;
      }
      if (line['optional'] === true) {
        item.optional = true;
      }
      ingredients.push(item);
    }
    const instructions = steps
      .filter((step): step is string => isText(step, MAX_STEP_LENGTH))
      .map((step) => step.trim())
      .slice(0, MAX_STEPS);
    if (ingredients.length === 0 || instructions.length === 0) {
      continue;
    }
    ids.add(id);
    result.push({ id, name: entry['name'].trim(), image: CUSTOM_IMAGE, method, ingredients, instructions, custom: true });
  }
  return result;
}
