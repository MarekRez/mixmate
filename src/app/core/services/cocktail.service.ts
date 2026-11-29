import { Service, inject, signal } from '@angular/core';
import cocktailsJson from '../../../assets/data/cocktails.json';
import { Cocktail, PreparationMethod } from '../models/cocktail';
import { normalizeText } from '../text';
import { IngredientService } from './ingredient.service';

/** Reads the bundled cocktail data (DESIGN.md, section 8). Components never load the JSON themselves. */
@Service()
export class CocktailService {
  private readonly ingredientService = inject(IngredientService);
  private readonly allCocktails = signal(cocktailsJson as Cocktail[]);

  readonly cocktails = this.allCocktails.asReadonly();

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
