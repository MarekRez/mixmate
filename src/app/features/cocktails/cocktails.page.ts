import { Component, computed, inject, signal } from '@angular/core';
import {
  IonContent,
  IonHeader,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { PreparationMethod } from '../../core/models/cocktail';
import { CocktailMatcherService } from '../../core/services/cocktail-matcher.service';
import { CocktailService } from '../../core/services/cocktail.service';
import { UserStateService } from '../../core/services/user-state.service';
import { CocktailCardComponent } from '../../shared/components/cocktail-card/cocktail-card.component';

const METHODS: readonly PreparationMethod[] = ['shake', 'stir', 'build', 'blend'];

/** The whole catalogue with search by name and a filter by method; each item shows if it can be made now (features 4.3, 4.4). */
@Component({
  selector: 'app-cocktails',
  templateUrl: 'cocktails.page.html',
  styleUrl: 'cocktails.page.scss',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonSearchbar,
    IonSegment,
    IonSegmentButton,
    CocktailCardComponent,
  ],
})
export class CocktailsPage {
  private readonly cocktailService = inject(CocktailService);
  private readonly matcher = inject(CocktailMatcherService);
  private readonly userState = inject(UserStateService);

  protected readonly methods = METHODS;
  protected readonly loaded = this.userState.loaded;
  protected readonly query = signal('');
  protected readonly method = signal<PreparationMethod | null>(null);
  protected readonly cocktails = computed(() => this.cocktailService.search(this.query(), this.method()));
  protected readonly canMakeIds = computed(
    () => new Set(this.matcher.canMake().map((match) => match.cocktail.id)),
  );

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
}
