import { Component, computed, inject, signal } from '@angular/core';
import {
  IonContent,
  IonHeader,
  IonItem,
  IonList,
  IonListHeader,
  IonSearchbar,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular';
import { IngredientCategory } from '../../core/models/ingredient';
import { IngredientService } from '../../core/services/ingredient.service';
import { UserStateService } from '../../core/services/user-state.service';

const CATEGORY_LABELS: Record<IngredientCategory, string> = {
  spirits: 'Spirits',
  liqueurs: 'Liqueurs',
  juices: 'Juices',
  syrups: 'Syrups',
  bitters: 'Bitters',
  'fruit-and-herbs': 'Fruit and herbs',
  mixers: 'Mixers',
  other: 'Other',
};

/** The user's home bar: ingredients grouped by category, each with an available/unavailable toggle (features 2.1, 2.2, 2.4). */
@Component({
  selector: 'app-ingredients',
  templateUrl: 'ingredients.page.html',
  styleUrl: 'ingredients.page.scss',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonSearchbar,
    IonList,
    IonListHeader,
    IonItem,
    IonToggle,
  ],
})
export class IngredientsPage {
  private readonly ingredientService = inject(IngredientService);
  private readonly userState = inject(UserStateService);

  protected readonly loaded = this.userState.loaded;
  protected readonly query = signal('');
  protected readonly groups = computed(() => this.ingredientService.listByCategory(this.query()));
  protected readonly availableIds = computed(() => new Set(this.userState.availableIngredientIds()));

  protected categoryLabel(category: IngredientCategory): string {
    return CATEGORY_LABELS[category];
  }

  /** The searchbar value can be null or undefined when it is cleared. */
  protected onSearch(event: Event): void {
    const value = (event as CustomEvent<{ value?: string | null }>).detail.value;
    this.query.set(value ?? '');
  }

  protected toggle(ingredientId: string): void {
    // Saving may fail (blocked storage). The app keeps working with the in-memory state, so the error is ignored.
    this.userState.toggleIngredient(ingredientId).catch(() => undefined);
  }
}
