import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cart, cartOutline, checkmark, dice, settingsOutline } from 'ionicons/icons';
import { CocktailMatch } from '../../core/models/cocktail-match';
import { BAR_PRESETS, BarPreset } from '../../core/services/bar-presets';
import { cocktailOfTheDay, suggestPurchases } from '../../core/services/cocktail-insights';
import { CocktailMatcherService } from '../../core/services/cocktail-matcher.service';
import { CocktailService } from '../../core/services/cocktail.service';
import { IngredientService } from '../../core/services/ingredient.service';
import { UserStateService } from '../../core/services/user-state.service';
import { CocktailCardComponent } from '../../shared/components/cocktail-card/cocktail-card.component';

/** How many ingredients "Buy next" suggests. */
const MAX_SUGGESTIONS = 5;
/** How many unlocked cocktails are named in a suggestion. */
const NAMED_COCKTAILS = 3;

interface Suggestion {
  ingredientId: string;
  name: string;
  count: number;
  /** The first cocktails that this ingredient unlocks, by name. */
  examples: string;
}

/**
 * What the user can make now and what is missing one ingredient (features 3.1, 3.2, 3.3), plus the
 * cocktail of the day, a random cocktail, ready-made bars for a new user and tips what to buy next.
 */
@Component({
  selector: 'app-discover',
  templateUrl: 'discover.page.html',
  styleUrl: 'discover.page.scss',
  imports: [
    NgTemplateOutlet,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonContent,
    IonButton,
    IonIcon,
    CocktailCardComponent,
  ],
})
export class DiscoverPage {
  private readonly ingredientService = inject(IngredientService);
  private readonly cocktailService = inject(CocktailService);
  private readonly userState = inject(UserStateService);
  private readonly matcher = inject(CocktailMatcherService);
  private readonly router = inject(Router);

  protected readonly presets = BAR_PRESETS;
  protected readonly loaded = this.userState.loaded;
  protected readonly hasIngredients = computed(() => this.userState.availableIngredientIds().length > 0);
  protected readonly canMake = this.matcher.canMake;
  protected readonly missingOne = this.matcher.missingOne;
  protected readonly shoppingIds = computed(() => new Set(this.userState.shoppingListIds()));

  /** Cocktails to choose from for the drink of the day and for "Surprise me": what can be made, or else everything. */
  private readonly pool = computed(() =>
    this.canMake().length > 0 ? this.canMake().map((match) => match.cocktail) : this.cocktailService.cocktails(),
  );
  protected readonly ofTheDay = computed(() => cocktailOfTheDay(this.pool(), new Date()));
  protected readonly ofTheDayCanMake = computed(() =>
    this.canMake().some((match) => match.cocktail.id === this.ofTheDay()?.id),
  );

  /** The ingredients that would unlock the most cocktails, with the names of some of them. */
  protected readonly suggestions = computed<Suggestion[]>(() =>
    suggestPurchases(this.missingOne())
      .slice(0, MAX_SUGGESTIONS)
      .map(({ ingredientId, cocktails }) => ({
        ingredientId,
        name: this.ingredientService.getById(ingredientId)?.name ?? ingredientId,
        count: cocktails.length,
        examples:
          cocktails
            .slice(0, NAMED_COCKTAILS)
            .map((cocktail) => cocktail.name)
            .join(', ') + (cocktails.length > NAMED_COCKTAILS ? ' and more' : ''),
      })),
  );

  constructor() {
    addIcons({ cart, cartOutline, checkmark, dice, settingsOutline });
  }

  /** The display name of the one missing ingredient of a match. */
  protected missingName(match: CocktailMatch): string | undefined {
    const id = match.missingIngredientIds[0];
    return this.ingredientService.getById(id)?.name;
  }

  /** Opens a random cocktail (one that can be made, when there is one). */
  protected surprise(): void {
    const pool = this.pool();
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      void this.router.navigate(['/cocktail', pick.id]);
    }
  }

  protected useBar(preset: BarPreset): void {
    // Saving may fail (blocked storage). The app keeps working with the in-memory state, so the error is ignored.
    this.userState.addAvailable(preset.ingredientIds).catch(() => undefined);
  }

  /** The user has the ingredient now: it is marked as available and leaves the shopping list. */
  protected haveIt(ingredientId: string): void {
    this.userState.markBought(ingredientId).catch(() => undefined);
  }

  protected toggleShopping(ingredientId: string): void {
    this.userState.toggleShopping(ingredientId).catch(() => undefined);
  }
}
