/** How often the user made a cocktail, and the day of the last time (YYYY-MM-DD). */
export interface MadeEntry {
  count: number;
  last: string;
}

export interface UserState {
  availableIngredientIds: string[];
  favouriteCocktailIds: string[];
  /** Ingredient IDs the user wants to buy. */
  shoppingListIds: string[];
  /** cocktail ID -> the user's own note */
  cocktailNotes: Record<string, string>;
  /** cocktail ID -> how often it was made */
  cocktailMade: Record<string, MadeEntry>;
  /** cocktail ID -> photo file name */
  cocktailPhotos: Record<string, string>;
}

/** The part of the user state that goes into a backup file. Photo files stay on the device. */
export type UserBackupData = Omit<UserState, 'cocktailPhotos'>;
