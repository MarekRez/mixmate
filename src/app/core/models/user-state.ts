export interface UserState {
  availableIngredientIds: string[];
  favouriteCocktailIds: string[];
  /** cocktail ID -> photo file name */
  cocktailPhotos: Record<string, string>;
}
