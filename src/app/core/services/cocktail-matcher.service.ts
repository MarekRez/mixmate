import { Service, computed, inject } from '@angular/core';
import { CocktailMatch, MatchStatus } from '../models/cocktail-match';
import { matchCocktail } from './cocktail-matcher';
import { CocktailService } from './cocktail.service';
import { IngredientService } from './ingredient.service';
import { UserStateService } from './user-state.service';

/**
 * Matches for all cocktails (DESIGN.md, sections 6 and 8). It only wires the data and
 * the user's available ingredients into `matchCocktail`, where the rule itself lives.
 */
@Service()
export class CocktailMatcherService {
  private readonly cocktailService = inject(CocktailService);
  private readonly ingredientService = inject(IngredientService);
  private readonly userState = inject(UserStateService);

  private readonly stapleIds = computed(
    () =>
      new Set(
        this.ingredientService
          .ingredients()
          .filter((ingredient) => ingredient.staple)
          .map((ingredient) => ingredient.id),
      ),
  );

  /** One match per cocktail, in catalogue order. Recalculated when the available ingredients change. */
  readonly matches = computed<CocktailMatch[]>(() => {
    const available = new Set(this.userState.availableIngredientIds());
    const staples = this.stapleIds();

    return this.cocktailService.cocktails().map((cocktail) => matchCocktail(cocktail, available, staples));
  });

  /** The matches that can be made now, sorted by cocktail name A to Z. */
  readonly canMake = computed(() => this.withStatus('can-make'));

  /** The matches that miss exactly one ingredient, sorted by cocktail name A to Z. */
  readonly missingOne = computed(() => this.withStatus('missing-one'));

  /** The match of one cocktail, or undefined for an unknown id. */
  getMatch(cocktailId: string): CocktailMatch | undefined {
    return this.matches().find((match) => match.cocktail.id === cocktailId);
  }

  private withStatus(status: MatchStatus): CocktailMatch[] {
    return this.matches()
      .filter((match) => match.status === status)
      .sort((a, b) => a.cocktail.name.localeCompare(b.cocktail.name));
  }
}
