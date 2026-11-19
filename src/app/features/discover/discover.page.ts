import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { CocktailMatch } from '../../core/models/cocktail-match';
import { CocktailMatcherService } from '../../core/services/cocktail-matcher.service';
import { IngredientService } from '../../core/services/ingredient.service';
import { UserStateService } from '../../core/services/user-state.service';
import { CocktailCardComponent } from '../../shared/components/cocktail-card/cocktail-card.component';

/** What the user can make now and what is missing one ingredient (features 3.1, 3.2, 3.3). */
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
    IonContent,
    IonButton,
    CocktailCardComponent,
  ],
})
export class DiscoverPage {
  private readonly ingredientService = inject(IngredientService);
  private readonly userState = inject(UserStateService);
  private readonly matcher = inject(CocktailMatcherService);

  protected readonly loaded = this.userState.loaded;
  protected readonly hasIngredients = computed(() => this.userState.availableIngredientIds().length > 0);
  protected readonly canMake = this.matcher.canMake;
  protected readonly missingOne = this.matcher.missingOne;

  /** The display name of the one missing ingredient of a match. */
  protected missingName(match: CocktailMatch): string | undefined {
    const id = match.missingIngredientIds[0];
    return this.ingredientService.getById(id)?.name;
  }
}
