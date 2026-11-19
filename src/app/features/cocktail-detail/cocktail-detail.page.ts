import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonList,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { heart, heartOutline } from 'ionicons/icons';
import { RecipeIngredient } from '../../core/models/cocktail';
import { CocktailMatcherService } from '../../core/services/cocktail-matcher.service';
import { CocktailService } from '../../core/services/cocktail.service';
import { IngredientService } from '../../core/services/ingredient.service';
import { UserStateService } from '../../core/services/user-state.service';

interface IngredientRow {
  id: string;
  name: string;
  /** "30 ml", or only the unit when there is no amount ("top up"). */
  amount: string;
  optional: boolean;
  missing: boolean;
}

/** One cocktail: recipe, missing ingredients and the favourite toggle (features 4.1, 4.2, 6.1). */
@Component({
  selector: 'app-cocktail-detail',
  templateUrl: 'cocktail-detail.page.html',
  styleUrl: 'cocktail-detail.page.scss',
  imports: [
    NgOptimizedImage,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
    IonList,
    IonItem,
  ],
})
export class CocktailDetailPage {
  private readonly cocktailService = inject(CocktailService);
  private readonly ingredientService = inject(IngredientService);
  private readonly matcher = inject(CocktailMatcherService);
  private readonly userState = inject(UserStateService);

  /** The route parameter, bound by `withComponentInputBinding`. */
  readonly id = input<string>();

  protected readonly loaded = this.userState.loaded;
  protected readonly cocktail = computed(() => {
    const id = this.id();
    return id === undefined ? undefined : this.cocktailService.getById(id);
  });
  protected readonly isFavourite = computed(() => {
    const id = this.id();
    return id !== undefined && this.userState.favouriteCocktailIds().includes(id);
  });
  protected readonly rows = computed<IngredientRow[]>(() => {
    const cocktail = this.cocktail();
    if (!cocktail) {
      return [];
    }
    const missing = new Set(this.matcher.getMatch(cocktail.id)?.missingIngredientIds);
    return cocktail.ingredients.map((item) => ({
      id: item.ingredientId,
      name: this.ingredientService.getById(item.ingredientId)?.name ?? item.ingredientId,
      amount: formatAmount(item),
      optional: item.optional === true,
      missing: missing.has(item.ingredientId),
    }));
  });

  constructor() {
    addIcons({ heart, heartOutline });
  }

  protected toggleFavourite(): void {
    const id = this.id();
    if (id !== undefined) {
      // Saving may fail (blocked storage). The app keeps working with the in-memory state, so the error is ignored.
      this.userState.toggleFavourite(id).catch(() => undefined);
    }
  }
}

function formatAmount(item: RecipeIngredient): string {
  return item.amount === undefined ? item.unit : `${item.amount} ${item.unit}`;
}
