import { Service, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import ingredientsJson from '../../../assets/data/ingredients.json';
import { Cocktail } from '../models/cocktail';
import { Ingredient } from '../models/ingredient';
import { sanitizeCocktails, sanitizeIngredients } from './custom-recipes';

const COCKTAILS_KEY = 'customCocktails';
const INGREDIENTS_KEY = 'customIngredients';

/** The part of a backup that holds the recipes of the user. */
export interface CustomRecipesData {
  customCocktails: Cocktail[];
  customIngredients: Ingredient[];
}

async function readJson(key: string): Promise<unknown> {
  try {
    const { value } = await Preferences.get({ key });
    return value === null ? undefined : JSON.parse(value);
  } catch {
    return undefined;
  }
}

const BUNDLED_INGREDIENT_IDS: ReadonlySet<string> = new Set((ingredientsJson as Ingredient[]).map(({ id }) => id));

/**
 * The cocktails and ingredients the user wrote (DESIGN.md, section 17). It only stores them.
 * `CocktailService` and `IngredientService` merge them with the bundled data, and the form checks what the user types,
 * so this service does not depend on them.
 */
@Service()
export class CustomRecipesService {
  private readonly cocktailList = signal<Cocktail[]>([]);
  private readonly ingredientList = signal<Ingredient[]>([]);

  readonly cocktails = this.cocktailList.asReadonly();
  readonly ingredients = this.ingredientList.asReadonly();

  /** Resolves when the stored recipes are loaded. */
  readonly ready: Promise<void> = this.load();

  /** Adds a cocktail, or replaces the one with the same id, together with the new ingredients it uses. */
  async save(cocktail: Cocktail, newIngredients: readonly Ingredient[] = []): Promise<void> {
    await this.ready;
    const known = new Set(this.ingredientList().map(({ id }) => id));
    this.ingredientList.update((list) => [...list, ...newIngredients.filter(({ id }) => !known.has(id))]);
    this.cocktailList.update((list) =>
      list.some(({ id }) => id === cocktail.id)
        ? list.map((item) => (item.id === cocktail.id ? cocktail : item))
        : [...list, cocktail],
    );
    this.pruneIngredients();
    await this.saveAll();
  }

  async remove(cocktailId: string): Promise<void> {
    await this.ready;
    this.cocktailList.update((list) => list.filter(({ id }) => id !== cocktailId));
    this.pruneIngredients();
    await this.saveAll();
  }

  /** Deletes all recipes of the user. */
  async clear(): Promise<void> {
    await this.restore({ customCocktails: [], customIngredients: [] });
  }

  backupData(): CustomRecipesData {
    return { customCocktails: this.cocktailList(), customIngredients: this.ingredientList() };
  }

  /** Replaces the recipes with backup data. Unusable entries and cocktails with unknown ingredients are dropped. */
  async restore(raw: unknown): Promise<void> {
    await this.ready;
    const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
    this.apply(data[COCKTAILS_KEY], data[INGREDIENTS_KEY]);
    this.pruneIngredients();
    await this.saveAll();
  }

  private async load(): Promise<void> {
    const [cocktails, ingredients] = await Promise.all([readJson(COCKTAILS_KEY), readJson(INGREDIENTS_KEY)]);
    this.apply(cocktails, ingredients);
    this.pruneIngredients();
  }

  private apply(cocktails: unknown, ingredients: unknown): void {
    const ownIngredients = sanitizeIngredients(ingredients);
    const known = new Set([...BUNDLED_INGREDIENT_IDS, ...ownIngredients.map(({ id }) => id)]);
    this.ingredientList.set(ownIngredients);
    this.cocktailList.set(sanitizeCocktails(cocktails, (id) => known.has(id)));
  }

  /** An ingredient of the user that no recipe uses any more is removed. */
  private pruneIngredients(): void {
    const used = new Set(this.cocktailList().flatMap((cocktail) => cocktail.ingredients.map((item) => item.ingredientId)));
    this.ingredientList.update((list) => list.filter(({ id }) => used.has(id)));
  }

  private async saveAll(): Promise<void> {
    await Promise.all([
      Preferences.set({ key: COCKTAILS_KEY, value: JSON.stringify(this.cocktailList()) }),
      Preferences.set({ key: INGREDIENTS_KEY, value: JSON.stringify(this.ingredientList()) }),
    ]);
  }
}
