import { Cocktail, PreparationMethod, RecipeIngredient } from '../models/cocktail';
import { CocktailMatch } from '../models/cocktail-match';
import { Ingredient } from '../models/ingredient';

/**
 * Pure helpers that derive extra information from the recipes (strength, what to buy next,
 * similar drinks, the drink of the day). They have no Angular dependency, so they are easy to test.
 */

export type StrengthLabel = 'non-alcoholic' | 'light' | 'medium' | 'strong';

export interface Strength {
  /** Estimated alcohol by volume of the finished drink, in percent. */
  abv: number;
  alcoholMl: number;
  /** Standard drinks of 10 g pure alcohol. */
  standardDrinks: number;
  label: StrengthLabel;
}

/** Melted ice makes a drink bigger and weaker. The factors are typical values for each method. */
const DILUTION: Record<PreparationMethod, number> = { shake: 1.25, stir: 1.2, build: 1.1, blend: 1.3 };
const ALCOHOL_GRAMS_PER_ML = 0.789;
const STANDARD_DRINK_GRAMS = 10;

/** The volume in ml of an amount in another unit. A top up is about 60 ml. Fruit and garnish count as nothing. */
function volumeMl(item: RecipeIngredient): number {
  const amount = item.amount ?? 1;
  switch (item.unit) {
    case 'ml':
      return amount;
    case 'dash':
      return amount;
    case 'tsp':
      return amount * 5;
    case 'splash':
      return amount * 10;
    case 'top up':
      return 60;
    default:
      return item.ingredientId === 'egg-white' && item.unit === 'piece' ? amount * 30 : 0;
  }
}

/**
 * A rough estimate of the strength of a drink. Only required ingredients count, and the result is an
 * approximation (it is shown with an "about" sign): real drinks depend on ice, shaking time and the bottle.
 */
export function estimateStrength(
  cocktail: Cocktail,
  getIngredient: (id: string) => Ingredient | undefined,
): Strength {
  let liquidMl = 0;
  let alcoholMl = 0;
  for (const item of cocktail.ingredients) {
    if (item.optional) {
      continue;
    }
    const volume = volumeMl(item);
    liquidMl += volume;
    alcoholMl += (volume * (getIngredient(item.ingredientId)?.abv ?? 0)) / 100;
  }

  const totalMl = liquidMl * DILUTION[cocktail.method];
  const abv = totalMl > 0 ? (alcoholMl / totalMl) * 100 : 0;
  const standardDrinks = (alcoholMl * ALCOHOL_GRAMS_PER_ML) / STANDARD_DRINK_GRAMS;
  const label: StrengthLabel = alcoholMl === 0 ? 'non-alcoholic' : abv < 10 ? 'light' : abv < 20 ? 'medium' : 'strong';

  return { abv, alcoholMl, standardDrinks, label };
}

/** True when no ingredient of the recipe contains alcohol. */
export function isNonAlcoholic(cocktail: Cocktail, getIngredient: (id: string) => Ingredient | undefined): boolean {
  return cocktail.ingredients.every((item) => !getIngredient(item.ingredientId)?.abv);
}

export interface PurchaseSuggestion {
  ingredientId: string;
  /** The cocktails that become possible when this ingredient is added. */
  cocktails: Cocktail[];
}

/**
 * Which single ingredient would unlock the most cocktails: the matches that miss exactly one
 * ingredient, grouped by that ingredient. Most cocktails first, then by ingredient id.
 */
export function suggestPurchases(missingOne: readonly CocktailMatch[]): PurchaseSuggestion[] {
  const byIngredient = new Map<string, Cocktail[]>();
  for (const match of missingOne) {
    const id = match.missingIngredientIds[0];
    if (id !== undefined) {
      byIngredient.set(id, [...(byIngredient.get(id) ?? []), match.cocktail]);
    }
  }

  return [...byIngredient.entries()]
    .map(([ingredientId, cocktails]) => ({ ingredientId, cocktails }))
    .sort((a, b) => b.cocktails.length - a.cocktails.length || a.ingredientId.localeCompare(b.ingredientId));
}

/** The required, non-staple ingredient ids of a cocktail. */
function coreIngredients(cocktail: Cocktail, stapleIds: ReadonlySet<string>): Set<string> {
  return new Set(
    cocktail.ingredients
      .filter((item) => !item.optional && !stapleIds.has(item.ingredientId))
      .map((item) => item.ingredientId),
  );
}

/**
 * Cocktails that are made from similar ingredients: the overlap of the required ingredients
 * (Jaccard index), a small bonus for the same method. Cocktails without any overlap are not similar.
 */
export function similarCocktails(
  cocktail: Cocktail,
  all: readonly Cocktail[],
  stapleIds: ReadonlySet<string>,
  limit = 4,
): Cocktail[] {
  const mine = coreIngredients(cocktail, stapleIds);

  return all
    .filter((other) => other.id !== cocktail.id)
    .map((other) => {
      const theirs = coreIngredients(other, stapleIds);
      const shared = [...mine].filter((id) => theirs.has(id)).length;
      const union = new Set([...mine, ...theirs]).size;
      const score = shared === 0 ? 0 : shared / union + (other.method === cocktail.method ? 0.05 : 0);
      return { other, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.other.name.localeCompare(b.other.name))
    .slice(0, limit)
    .map((entry) => entry.other);
}

/** A stable number for a text (djb2), so the same day always gives the same drink. */
function hash(text: string): number {
  let value = 5381;
  for (const char of text) {
    value = ((value << 5) + value + char.charCodeAt(0)) >>> 0;
  }
  return value;
}

/** The local date as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** One item for the given day, the same for the whole day. Undefined for an empty list. */
export function cocktailOfTheDay<T extends { id: string }>(items: readonly T[], date: Date): T | undefined {
  if (items.length === 0) {
    return undefined;
  }
  const sorted = [...items].sort((a, b) => a.id.localeCompare(b.id));
  return sorted[hash(dayKey(date)) % sorted.length];
}
