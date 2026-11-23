import { NgOptimizedImage } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, input } from '@angular/core';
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
import { alarm, heart, heartOutline, timerOutline } from 'ionicons/icons';
import { RecipeIngredient } from '../../core/models/cocktail';
import { CocktailMatcherService } from '../../core/services/cocktail-matcher.service';
import { CocktailService } from '../../core/services/cocktail.service';
import { IngredientService } from '../../core/services/ingredient.service';
import { timerDuration } from '../../core/services/preparation-timer';
import { PreparationTimerService } from '../../core/services/preparation-timer.service';
import { UserStateService } from '../../core/services/user-state.service';

interface IngredientRow {
  id: string;
  name: string;
  /** "30 ml", or only the unit when there is no amount ("top up"). */
  amount: string;
  optional: boolean;
  missing: boolean;
}

/** One cocktail: recipe, missing ingredients, the timer and the favourite toggle (features 4.1, 4.2, 5.1, 5.2, 6.1). */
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
  private readonly timer = inject(PreparationTimerService);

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

  /** The timer duration in seconds, or undefined when the cocktail has no timer (build, blend). */
  protected readonly duration = computed(() => {
    const cocktail = this.cocktail();
    return cocktail ? timerDuration(cocktail) : undefined;
  });
  /** The remaining seconds of this cocktail's timer, 0 when the time is up, undefined when it is not running. */
  protected readonly remaining = computed(() =>
    this.timer.cocktailId() === this.id() ? this.timer.remainingSeconds() : undefined,
  );
  protected readonly finished = computed(() => this.remaining() === 0);

  constructor() {
    addIcons({ alarm, heart, heartOutline, timerOutline });
    // A timer belongs to the cocktail on screen. It is stopped when the page is left or another
    // cocktail is opened, so there is no vibration or stale time for a recipe the user no longer sees.
    effect(() => {
      this.id();
      this.timer.cancel();
    });
    inject(DestroyRef).onDestroy(() => this.timer.cancel());
  }

  /** Ionic calls this when the page is navigated away from but kept in the stack. */
  ionViewWillLeave(): void {
    this.timer.cancel();
  }

  protected startTimer(): void {
    const cocktail = this.cocktail();
    if (cocktail) {
      this.timer.start(cocktail);
    }
  }

  protected cancelTimer(): void {
    this.timer.cancel();
  }

  protected formatTime(seconds: number): string {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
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
