import { Service, inject, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { CocktailService } from './cocktail.service';
import { IngredientService } from './ingredient.service';

const INGREDIENTS_KEY = 'availableIngredientIds';
const FAVOURITES_KEY = 'favouriteCocktailIds';
const PHOTOS_KEY = 'cocktailPhotos';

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

/**
 * The user's data on this device (DESIGN.md, sections 8 and 9): available ingredients,
 * favourites and photo references. Loaded at startup, saved to Capacitor Preferences after each change.
 */
@Service()
export class UserStateService {
  private readonly ingredientService = inject(IngredientService);
  private readonly cocktailService = inject(CocktailService);

  private readonly availableIds = signal<string[]>([]);
  private readonly favouriteIds = signal<string[]>([]);
  private readonly photos = signal<Record<string, string>>({});

  readonly availableIngredientIds = this.availableIds.asReadonly();
  readonly favouriteCocktailIds = this.favouriteIds.asReadonly();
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

  async toggleFavourite(cocktailId: string): Promise<void> {
    await this.ready;
    this.favouriteIds.update((ids) => toggled(ids, cocktailId));
    await this.save(FAVOURITES_KEY, this.favouriteIds());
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

  private async load(): Promise<void> {
    const [ingredients, favourites, photos] = await Promise.all([
      readJson(INGREDIENTS_KEY),
      readJson(FAVOURITES_KEY),
      readJson(PHOTOS_KEY),
    ]);

    // IDs that left the dataset are ignored (DESIGN.md, section 9).
    const isIngredient = (id: string) => this.ingredientService.getById(id) !== undefined;
    const isCocktail = (id: string) => this.cocktailService.getById(id) !== undefined;

    this.availableIds.set(toIdList(ingredients, isIngredient));
    this.favouriteIds.set(toIdList(favourites, isCocktail));
    this.photos.set(toPhotoMap(photos, isCocktail));
    this.loadedFlag.set(true);
  }

  private async save(key: string, value: unknown): Promise<void> {
    await Preferences.set({ key, value: JSON.stringify(value) });
  }
}

function toggled(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((existing) => existing !== id) : [...ids, id];
}
