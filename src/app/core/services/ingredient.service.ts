import { Service, computed, inject } from '@angular/core';
import ingredientsJson from '../../../assets/data/ingredients.json';
import { Ingredient, IngredientCategory } from '../models/ingredient';
import { normalizeText } from '../text';
import { CustomRecipesService } from './custom-recipes.service';

export interface IngredientGroup {
  category: IngredientCategory;
  ingredients: Ingredient[];
}

/** Display order of the categories on the Ingredients screen (SPEC feature 2.1). */
const CATEGORY_ORDER: readonly IngredientCategory[] = [
  'spirits',
  'liqueurs',
  'juices',
  'syrups',
  'bitters',
  'fruit-and-herbs',
  'mixers',
  'other',
];

const BUNDLED = ingredientsJson as Ingredient[];

/**
 * Reads the bundled ingredient data and adds the ingredients the user created for recipes of their own
 * (DESIGN.md, sections 8 and 17). Components never load the JSON themselves.
 */
@Service()
export class IngredientService {
  private readonly customRecipes = inject(CustomRecipesService);
  private readonly allIngredients = computed(() => [...BUNDLED, ...this.customRecipes.ingredients()]);

  /** All ingredients, staples included. */
  readonly ingredients = this.allIngredients;

  getById(id: string): Ingredient | undefined {
    return this.allIngredients().find((ingredient) => ingredient.id === id);
  }

  /**
   * Non-staple ingredients whose name contains the query (ignoring case and accents).
   * Staples are never listed, because the user does not have to mark them (feature 1.2).
   */
  search(query = ''): Ingredient[] {
    const needle = normalizeText(query);

    return this.allIngredients().filter(
      (ingredient) => !ingredient.staple && normalizeText(ingredient.name).includes(needle),
    );
  }

  /** Non-staple ingredients grouped by category, optionally filtered by name. Empty groups are left out. */
  listByCategory(query = ''): IngredientGroup[] {
    const found = this.search(query);

    return CATEGORY_ORDER.map((category) => ({
      category,
      ingredients: found.filter((ingredient) => ingredient.category === category),
    })).filter((group) => group.ingredients.length > 0);
  }
}
