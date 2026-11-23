import { NgOptimizedImage } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonCard, IonCardContent } from '@ionic/angular';
import { Cocktail } from '../../../core/models/cocktail';

/** A cocktail in a list: image, name, method and optionally the missing ingredient. It links to the detail (DESIGN.md, section 4). */
@Component({
  selector: 'app-cocktail-card',
  templateUrl: 'cocktail-card.component.html',
  styleUrl: 'cocktail-card.component.scss',
  imports: [RouterLink, IonCard, IonCardContent, NgOptimizedImage],
})
export class CocktailCardComponent {
  readonly cocktail = input.required<Cocktail>();
  /** Display name of the missing ingredient, shown only when given. */
  readonly missingIngredient = input<string>();
  /** Whether the user can make the cocktail now. Nothing is shown when it is not given. */
  readonly canMake = input<boolean>();
}
