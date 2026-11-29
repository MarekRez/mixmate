import { Service, inject, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { MadeEntry, UserBackupData } from '../models/user-state';
import { dayKey } from './cocktail-insights';
import { CocktailService } from './cocktail.service';
import { CustomRecipesService } from './custom-recipes.service';
import { IngredientService } from './ingredient.service';

const INGREDIENTS_KEY = 'availableIngredientIds';
const FAVOURITES_KEY = 'favouriteCocktailIds';
const PHOTOS_KEY = 'cocktailPhotos';
const SHOPPING_KEY = 'shoppingListIds';
const NOTES_KEY = 'cocktailNotes';
const MADE_KEY = 'cocktailMade';

/** The longest note that is kept. */
export const MAX_NOTE_LENGTH = 2000;

/** Reads a stored value as JSON. Missing or invalid data gives undefined, never an error (feature 2.3). */
async function readJson(key: string): Promise<unknown> {
  try {
    const { value } = await Preferences.get({ key });
    return value === null ? undefined : JSON.parse(value);
  } catch {
    return undefined;
  }
}

/** Keeps only the strings that are known ids, without duplicates. Anything else gives an empty list. */
function toIdList(raw: unknown, isKnown: (id: string) => boolean): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const ids = raw.filter((item): item is string => typeof item === 'string' && isKnown(item));
  return [...new Set(ids)];
}

/** Keeps only the entries of a cocktail id -> file name object that are usable. Anything else gives an empty object. */
function toPhotoMap(raw: unknown, isKnown: (id: string) => boolean): Record<string, string> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }
  const photos: Record<string, string> = {};
  for (const [cocktailId, fileName] of Object.entries(raw)) {
    if (typeof fileName === 'string' && isKnown(cocktailId)) {
      photos[cocktailId] = fileName;
    }
  }
  return photos;
}

/** Keeps only the non-empty notes of known cocktails, cut to the maximum length. */
function toNoteMap(raw: unknown, isKnown: (id: string) => boolean): Record<string, string> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }
  const notes: Record<string, string> = {};
  for (const [cocktailId, note] of Object.entries(raw)) {
    if (typeof note === 'string' && note.trim() !== '' && isKnown(cocktailId)) {
      notes[cocktailId] = note.slice(0, MAX_NOTE_LENGTH);
    }
  }
  return notes;
}

/** Keeps only the usable made-it entries (a positive whole count and a date) of known cocktails. */
function toMadeMap(raw: unknown, isKnown: (id: string) => boolean): Record<string, MadeEntry> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }
  const made: Record<string, MadeEntry> = {};
  for (const [cocktailId, entry] of Object.entries(raw)) {
    const { count, last } = (entry ?? {}) as Partial<MadeEntry>;
    if (isKnown(cocktailId) && Number.isInteger(count) && (count as number) > 0 && typeof last === 'string') {
      made[cocktailId] = { count: count as number, last };
    }
  }
  return made;
}

/**
 * The user's data on this device (DESIGN.md, sections 8 and 9): available ingredients, favourites,
 * the shopping list, notes, how often a cocktail was made and photo references. Loaded at startup,
 * saved to Capacitor Preferences after each change.
 */
@Service()
export class UserStateService {
  private readonly ingredientService = inject(IngredientService);
  private readonly cocktailService = inject(CocktailService);
  private readonly customRecipes = inject(CustomRecipesService);

  private readonly availableIds = signal<string[]>([]);
  private readonly favouriteIds = signal<string[]>([]);
  private readonly shoppingIds = signal<string[]>([]);
  private readonly notes = signal<Record<string, string>>({});
  private readonly made = signal<Record<string, MadeEntry>>({});
  private readonly photos = signal<Record<string, string>>({});

  readonly availableIngredientIds = this.availableIds.asReadonly();
  readonly favouriteCocktailIds = this.favouriteIds.asReadonly();
  readonly shoppingListIds = this.shoppingIds.asReadonly();
  readonly cocktailNotes = this.notes.asReadonly();
  readonly cocktailMade = this.made.asReadonly();
  readonly cocktailPhotos = this.photos.asReadonly();

  private readonly loadedFlag = signal(false);
  /** False until the stored values are loaded. Screens show their content (and empty states) only when this is true. */
  readonly loaded = this.loadedFlag.asReadonly();

  /** Resolves when the stored values are loaded. Preferences is asynchronous, so the signals are empty until then. */
  readonly ready: Promise<void> = this.load();

  /** Marks an ingredient as available, or as unavailable if it already was available. */
  async toggleIngredient(ingredientId: string): Promise<void> {
    await this.ready;
    this.availableIds.update((ids) => toggled(ids, ingredientId));
    await this.save(INGREDIENTS_KEY, this.availableIds());
  }

  /** Marks several ingredients as available at once (for a ready-made bar). Known ids only, no duplicates. */
  async addAvailable(ingredientIds: readonly string[]): Promise<void> {
    await this.ready;
    const known = ingredientIds.filter((id) => this.isIngredient(id));
    this.availableIds.update((ids) => [...new Set([...ids, ...known])]);
    await this.save(INGREDIENTS_KEY, this.availableIds());
  }

  async toggleFavourite(cocktailId: string): Promise<void> {
    await this.ready;
    this.favouriteIds.update((ids) => toggled(ids, cocktailId));
    await this.save(FAVOURITES_KEY, this.favouriteIds());
  }

  /** Puts an ingredient on the shopping list, or takes it off if it already is on it. */
  async toggleShopping(ingredientId: string): Promise<void> {
    await this.ready;
    this.shoppingIds.update((ids) => toggled(ids, ingredientId));
    await this.save(SHOPPING_KEY, this.shoppingIds());
  }

  /** Puts several ingredients on the shopping list. Ingredients that are available or already listed are skipped. */
  async addToShopping(ingredientIds: readonly string[]): Promise<void> {
    await this.ready;
    const available = new Set(this.availableIds());
    const wanted = ingredientIds.filter((id) => this.isIngredient(id) && !available.has(id));
    this.shoppingIds.update((ids) => [...new Set([...ids, ...wanted])]);
    await this.save(SHOPPING_KEY, this.shoppingIds());
  }

  /** The user bought the ingredient: it leaves the shopping list and becomes available. */
  async markBought(ingredientId: string): Promise<void> {
    await this.ready;
    this.shoppingIds.update((ids) => ids.filter((id) => id !== ingredientId));
    this.availableIds.update((ids) => (ids.includes(ingredientId) ? ids : [...ids, ingredientId]));
    await Promise.all([this.save(SHOPPING_KEY, this.shoppingIds()), this.save(INGREDIENTS_KEY, this.availableIds())]);
  }

  /** Sets the note of a cocktail. An empty note removes it. */
  async setNote(cocktailId: string, note: string): Promise<void> {
    await this.ready;
    this.notes.update((current) => {
      const { [cocktailId]: _previous, ...others } = current;
      return note.trim() === '' ? others : { ...others, [cocktailId]: note.slice(0, MAX_NOTE_LENGTH) };
    });
    await this.save(NOTES_KEY, this.notes());
  }

  /** Counts one more time that the user made the cocktail, and remembers the day. */
  async markMade(cocktailId: string, today = new Date()): Promise<void> {
    await this.ready;
    this.made.update((current) => ({
      ...current,
      [cocktailId]: { count: (current[cocktailId]?.count ?? 0) + 1, last: dayKey(today) },
    }));
    await this.save(MADE_KEY, this.made());
  }

  /** Sets the photo file of a cocktail, replacing the previous one. Null removes the reference. */
  async setPhoto(cocktailId: string, fileName: string | null): Promise<void> {
    await this.ready;
    this.photos.update((current) => {
      const { [cocktailId]: _previous, ...others } = current;
      return fileName === null ? others : { ...others, [cocktailId]: fileName };
    });
    await this.save(PHOTOS_KEY, this.photos());
  }

  /** The user deleted a recipe of their own: its favourite, note, count and photo reference go with it. */
  async forgetCocktail(cocktailId: string): Promise<void> {
    await this.ready;
    const without = <T>(record: Record<string, T>): Record<string, T> => {
      const { [cocktailId]: _removed, ...others } = record;
      return others;
    };
    this.favouriteIds.update((ids) => ids.filter((id) => id !== cocktailId));
    this.notes.update(without);
    this.made.update(without);
    this.photos.update(without);
    await Promise.all([
      this.save(FAVOURITES_KEY, this.favouriteIds()),
      this.save(NOTES_KEY, this.notes()),
      this.save(MADE_KEY, this.made()),
      this.save(PHOTOS_KEY, this.photos()),
    ]);
  }

  /** The data for a backup file. Photo files stay on the device, so they are not part of it. */
  backupData(): UserBackupData {
    return {
      availableIngredientIds: this.availableIds(),
      favouriteCocktailIds: this.favouriteIds(),
      shoppingListIds: this.shoppingIds(),
      cocktailNotes: this.notes(),
      cocktailMade: this.made(),
    };
  }

  /** Replaces the user's data with a backup. Unknown ids and unusable values are dropped, as when loading. */
  async restore(raw: unknown): Promise<void> {
    await this.ready;
    const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
    this.apply(data);
    await this.saveAll();
  }

  /** Deletes the ingredients, favourites, shopping list, notes and made-it counts. Photos stay. */
  async resetAll(): Promise<void> {
    await this.restore({});
  }

  private async load(): Promise<void> {
    // The recipes of the user are cocktails too, so their ids are known before the stored ids are checked.
    await this.customRecipes.ready;
    const [ingredients, favourites, shopping, notes, made, photos] = await Promise.all([
      readJson(INGREDIENTS_KEY),
      readJson(FAVOURITES_KEY),
      readJson(SHOPPING_KEY),
      readJson(NOTES_KEY),
      readJson(MADE_KEY),
      readJson(PHOTOS_KEY),
    ]);

    this.apply({
      [INGREDIENTS_KEY]: ingredients,
      [FAVOURITES_KEY]: favourites,
      [SHOPPING_KEY]: shopping,
      [NOTES_KEY]: notes,
      [MADE_KEY]: made,
    });
    // IDs that left the dataset are ignored (DESIGN.md, section 9).
    this.photos.set(toPhotoMap(photos, (id) => this.isCocktail(id)));
    this.loadedFlag.set(true);
  }

  private apply(data: Record<string, unknown>): void {
    this.availableIds.set(toIdList(data[INGREDIENTS_KEY], (id) => this.isIngredient(id)));
    this.favouriteIds.set(toIdList(data[FAVOURITES_KEY], (id) => this.isCocktail(id)));
    this.shoppingIds.set(toIdList(data[SHOPPING_KEY], (id) => this.isIngredient(id)));
    this.notes.set(toNoteMap(data[NOTES_KEY], (id) => this.isCocktail(id)));
    this.made.set(toMadeMap(data[MADE_KEY], (id) => this.isCocktail(id)));
  }

  private isIngredient(id: string): boolean {
    return this.ingredientService.getById(id) !== undefined;
  }

  private isCocktail(id: string): boolean {
    return this.cocktailService.getById(id) !== undefined;
  }

  private async saveAll(): Promise<void> {
    await Promise.all([
      this.save(INGREDIENTS_KEY, this.availableIds()),
      this.save(FAVOURITES_KEY, this.favouriteIds()),
      this.save(SHOPPING_KEY, this.shoppingIds()),
      this.save(NOTES_KEY, this.notes()),
      this.save(MADE_KEY, this.made()),
    ]);
  }

  private async save(key: string, value: unknown): Promise<void> {
    await Preferences.set({ key, value: JSON.stringify(value) });
  }
}

function toggled(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((existing) => existing !== id) : [...ids, id];
}
