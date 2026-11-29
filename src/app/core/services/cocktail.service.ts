import { Service, computed, inject } from '@angular/core';
import cocktailsJson from '../../../assets/data/cocktails.json';
import { Cocktail, PreparationMethod } from '../models/cocktail';
import { normalizeText } from '../text';
import { CustomRecipesService } from './custom-recipes.service';
import { IngredientService } from './ingredient.service';

const BUNDLED = cocktailsJson as Cocktail[];

/**
 * Reads the bundled cocktail data and adds the recipes of the user after it (DESIGN.md, sections 8 and 17).
 * Components never load the JSON themselves.
 */
@Service()
export class CocktailService {
  private readonly ingredientService = inject(IngredientService);
  private readonly customRecipes = inject(CustomRecipesService);
  private readonly allCocktails = computed(() => [...BUNDLED, ...this.customRecipes.cocktails()]);

  readonly cocktails = this.allCocktails;

  getById(id: string): Cocktail | undefined {
    return this.allCocktails().find((cocktail) => cocktail.id === id);
  }

  /**
   * Cocktails whose name or an ingredient name contains the query, ignoring case and accents,
   * optionally only those made with the given method. Name matches come first, then ingredient
   * matches, each in catalogue order. Without a query and a method the whole catalogue is returned.
   */
  search(query = '', method?: PreparationMethod | null): Cocktail[] {
    const needle = normalizeText(query);
    const byMethod = this.allCocktails().filter((cocktail) => !method || cocktail.method === method);
    if (needle === '') {
      return byMethod;
    }

    const nameMatches = byMethod.filter((cocktail) => normalizeText(cocktail.name).includes(needle));
    const byIngredient = byMethod.filter(
      (cocktail) => !nameMatches.includes(cocktail) && this.hasIngredientNamed(cocktail, needle),
    );
    return [...nameMatches, ...byIngredient];
  }

  private hasIngredientNamed(cocktail: Cocktail, needle: string): boolean {
    return cocktail.ingredients.some((item) => {
      const name = this.ingredientService.getById(item.ingredientId)?.name ?? '';
      return normalizeText(name).includes(needle);
    });
  }
}
