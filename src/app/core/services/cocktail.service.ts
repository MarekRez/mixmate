import { Service, signal } from '@angular/core';
import cocktailsJson from '../../../assets/data/cocktails.json';
import { Cocktail, PreparationMethod } from '../models/cocktail';

/** Reads the bundled cocktail data (DESIGN.md, section 8). Components never load the JSON themselves. */
@Service()
export class CocktailService {
  private readonly allCocktails = signal(cocktailsJson as Cocktail[]);

  readonly cocktails = this.allCocktails.asReadonly();

  getById(id: string): Cocktail | undefined {
    return this.allCocktails().find((cocktail) => cocktail.id === id);
  }

  /**
   * Cocktails whose name contains the query (case-insensitive), optionally only
   * those made with the given method. Without both, the whole catalogue is returned.
   */
  search(query = '', method?: PreparationMethod | null): Cocktail[] {
    const needle = query.trim().toLowerCase();

    return this.allCocktails().filter(
      (cocktail) => cocktail.name.toLowerCase().includes(needle) && (!method || cocktail.method === method),
    );
  }
}
