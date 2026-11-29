import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';
import { PreparationMethod } from '../../core/models/cocktail';
import { isNonAlcoholic } from '../../core/services/cocktail-insights';
import { CocktailMatcherService } from '../../core/services/cocktail-matcher.service';
import { CocktailService } from '../../core/services/cocktail.service';
import { IngredientService } from '../../core/services/ingredient.service';
import { UserStateService } from '../../core/services/user-state.service';
import { CocktailCardComponent } from '../../shared/components/cocktail-card/cocktail-card.component';

const METHODS: readonly PreparationMethod[] = ['shake', 'stir', 'build', 'blend'];

type FilterId = 'can-make' | 'favourites' | 'no-alcohol' | 'mine';

interface FilterChip {
  id: FilterId;
  label: string;
}

const FILTERS: readonly FilterChip[] = [
  { id: 'can-make', label: 'Can make' },
  { id: 'favourites', label: 'Favourites' },
  { id: 'no-alcohol', label: 'No alcohol' },
];

/** Shown only when the user has written a recipe. */
const MINE_FILTER: FilterChip = { id: 'mine', label: 'My recipes' };

/**
 * The whole catalogue with search by name or ingredient, a filter by method and the filters "can make",
 * "favourites" and "no alcohol"; each item shows if it can be made now (features 4.3, 4.4).
 */
@Component({
  selector: 'app-cocktails',
  templateUrl: 'cocktails.page.html',
  styleUrl: 'cocktails.page.scss',
  imports: [
    RouterLink,
    IonButton,
    IonIcon,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonSearchbar,
    IonSegment,
    IonSegmentButton,
    IonChip,
    CocktailCardComponent,
  ],
})
export class CocktailsPage {
  private readonly cocktailService = inject(CocktailService);
  private readonly ingredientService = inject(IngredientService);
  private readonly matcher = inject(CocktailMatcherService);
  private readonly userState = inject(UserStateService);

  protected readonly methods = METHODS;
  protected readonly filters = computed(() =>
    this.cocktailService.cocktails().some((cocktail) => cocktail.custom) ? [...FILTERS, MINE_FILTER] : FILTERS,
  );
  protected readonly loaded = this.userState.loaded;
  constructor() {
    addIcons({ add });
  }

  protected readonly query = signal('');
  protected readonly method = signal<PreparationMethod | null>(null);
  protected readonly activeFilters = signal<ReadonlySet<FilterId>>(new Set());
  protected readonly canMakeIds = computed(
    () => new Set(this.matcher.canMake().map((match) => match.cocktail.id)),
  );
  protected readonly cocktails = computed(() => {
    const active = this.activeFilters();
    const favourites = new Set(this.userState.favouriteCocktailIds());
    const canMake = this.canMakeIds();
    const getIngredient = (id: string) => this.ingredientService.getById(id);

    return this.cocktailService
      .search(this.query(), this.method())
      .filter((cocktail) => !active.has('can-make') || canMake.has(cocktail.id))
      .filter((cocktail) => !active.has('favourites') || favourites.has(cocktail.id))
      .filter((cocktail) => !active.has('mine') || cocktail.custom === true)
      .filter((cocktail) => !active.has('no-alcohol') || isNonAlcoholic(cocktail, getIngredient));
  });

  /** The searchbar value can be null or undefined when it is cleared. */
  protected onSearch(event: Event): void {
    const value = (event as CustomEvent<{ value?: string | null }>).detail.value;
    this.query.set(value ?? '');
  }

  /** "All" (or a missing value) clears the filter. */
  protected onMethod(event: Event): void {
    const value = (event as CustomEvent<{ value?: string | number | null }>).detail.value;
    this.method.set(METHODS.find((method) => method === value) ?? null);
  }

  protected toggleFilter(id: FilterId): void {
    this.activeFilters.update((current) => {
      const next = new Set(current);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }
}
