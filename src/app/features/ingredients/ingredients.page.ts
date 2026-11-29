import { Component, computed, inject, signal } from '@angular/core';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonList,
  IonListHeader,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cart, cartOutline, checkmark, close, shareOutline } from 'ionicons/icons';
import { IngredientCategory } from '../../core/models/ingredient';
import { IngredientService } from '../../core/services/ingredient.service';
import { shoppingListText } from '../../core/services/share-text';
import { ShareResult, ShareService } from '../../core/services/share.service';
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

type View = 'have' | 'buy';

/**
 * The user's home bar: ingredients grouped by category, each with an available/unavailable toggle
 * (features 2.1, 2.2, 2.4), and the shopping list of ingredients to buy.
 */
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
    IonSegment,
    IonSegmentButton,
    IonList,
    IonListHeader,
    IonItem,
    IonToggle,
    IonButton,
    IonIcon,
  ],
})
export class IngredientsPage {
  private readonly ingredientService = inject(IngredientService);
  private readonly userState = inject(UserStateService);
  private readonly share = inject(ShareService);

  protected readonly loaded = this.userState.loaded;
  protected readonly view = signal<View>('have');
  protected readonly query = signal('');
  protected readonly groups = computed(() => this.ingredientService.listByCategory(this.query()));
  protected readonly availableIds = computed(() => new Set(this.userState.availableIngredientIds()));
  protected readonly shoppingIds = computed(() => new Set(this.userState.shoppingListIds()));

  /** The ingredients on the shopping list, by name. */
  protected readonly shoppingList = computed(() =>
    this.userState
      .shoppingListIds()
      .map((id) => this.ingredientService.getById(id))
      .filter((ingredient) => ingredient !== undefined)
      .sort((a, b) => a.name.localeCompare(b.name)),
  );

  /** A message about the last share of the list, or undefined. */
  protected readonly shareMessage = signal<string | undefined>(undefined);

  constructor() {
    addIcons({ cart, cartOutline, checkmark, close, shareOutline });
  }

  protected categoryLabel(category: IngredientCategory): string {
    return CATEGORY_LABELS[category];
  }

  /** The searchbar value can be null or undefined when it is cleared. */
  protected onSearch(event: Event): void {
    const value = (event as CustomEvent<{ value?: string | null }>).detail.value;
    this.query.set(value ?? '');
  }

  protected onView(event: Event): void {
    const value = (event as CustomEvent<{ value?: string | number | null }>).detail.value;
    this.view.set(value === 'buy' ? 'buy' : 'have');
    this.shareMessage.set(undefined);
  }

  protected toggle(ingredientId: string): void {
    // Saving may fail (blocked storage). The app keeps working with the in-memory state, so the error is ignored.
    this.userState.toggleIngredient(ingredientId).catch(() => undefined);
  }

  protected toggleShopping(ingredientId: string): void {
    this.userState.toggleShopping(ingredientId).catch(() => undefined);
  }

  /** The ingredient was bought: it is available now and leaves the list. */
  protected bought(ingredientId: string): void {
    this.userState.markBought(ingredientId).catch(() => undefined);
  }

  protected async shareList(): Promise<void> {
    const text = shoppingListText(this.shoppingList().map((ingredient) => ingredient.name));
    const result = await this.share.shareText('Shopping list', text);
    this.shareMessage.set(MESSAGES[result]);
  }
}

const MESSAGES: Record<ShareResult, string | undefined> = {
  shared: undefined,
  cancelled: undefined,
  copied: 'The list was copied. You can paste it into a message or a note.',
  failed: 'The list could not be shared.',
};
