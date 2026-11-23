import { Component, computed, inject } from '@angular/core';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { Cocktail } from '../../core/models/cocktail';
import { CocktailService } from '../../core/services/cocktail.service';
import { UserStateService } from '../../core/services/user-state.service';
import { CocktailCardComponent } from '../../shared/components/cocktail-card/cocktail-card.component';

/** All favourite cocktails in one list (feature 6.2). */
@Component({
  selector: 'app-favourites',
  templateUrl: 'favourites.page.html',
  styleUrl: 'favourites.page.scss',
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, CocktailCardComponent],
})
export class FavouritesPage {
  private readonly cocktailService = inject(CocktailService);
  private readonly userState = inject(UserStateService);

  protected readonly loaded = this.userState.loaded;
  /** The favourites that exist in the dataset, sorted by name A to Z. */
  protected readonly favourites = computed(() =>
    this.userState
      .favouriteCocktailIds()
      .map((id) => this.cocktailService.getById(id))
      .filter((cocktail): cocktail is Cocktail => cocktail !== undefined)
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
}
