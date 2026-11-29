import { NgOptimizedImage } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonList,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  add,
  alarm,
  camera,
  cart,
  checkmarkCircle,
  heart,
  heartOutline,
  createOutline,
  trashOutline,
  remove,
  shareOutline,
  timerOutline,
} from 'ionicons/icons';
import { CameraPermissionDeniedError, CameraService } from '../../core/services/camera.service';
import { estimateStrength, similarCocktails } from '../../core/services/cocktail-insights';
import { CocktailMatcherService } from '../../core/services/cocktail-matcher.service';
import { CocktailService } from '../../core/services/cocktail.service';
import { CustomRecipesService } from '../../core/services/custom-recipes.service';
import { IngredientService } from '../../core/services/ingredient.service';
import { timerDuration } from '../../core/services/preparation-timer';
import { PreparationTimerService } from '../../core/services/preparation-timer.service';
import { RecipeLine, recipeText } from '../../core/services/share-text';
import { ShareResult, ShareService } from '../../core/services/share.service';
import { SettingsService } from '../../core/services/settings.service';
import { UserStateService } from '../../core/services/user-state.service';
import { formatAmount } from './format-amount';

const MAX_SERVINGS = 12;
const SIMILAR_COUNT = 4;

interface IngredientRow {
  id: string;
  name: string;
  /** "30 ml (1 oz)", or only the unit when there is no amount ("top up"). */
  amount: string;
  optional: boolean;
  missing: boolean;
}

/** One cocktail: recipe, missing ingredients, the timer, the favourite toggle and the photo (features 4.1, 4.2, 5.1, 5.2, 6.1, 7.1, 7.2). */
@Component({
  selector: 'app-cocktail-detail',
  templateUrl: 'cocktail-detail.page.html',
  styleUrl: 'cocktail-detail.page.scss',
  imports: [
    NgOptimizedImage,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
    IonList,
    IonItem,
    IonTextarea,
  ],
})
export class CocktailDetailPage {
  private readonly cocktailService = inject(CocktailService);
  private readonly ingredientService = inject(IngredientService);
  private readonly matcher = inject(CocktailMatcherService);
  private readonly userState = inject(UserStateService);
  private readonly timer = inject(PreparationTimerService);
  private readonly camera = inject(CameraService);
  private readonly share = inject(ShareService);
  private readonly settings = inject(SettingsService);
  private readonly recipes = inject(CustomRecipesService);
  private readonly router = inject(Router);

  /** The route parameter, bound by `withComponentInputBinding`. */
  readonly id = input<string>();

  protected readonly loaded = this.userState.loaded;
  protected readonly cocktail = computed(() => {
    const id = this.id();
    return id === undefined ? undefined : this.cocktailService.getById(id);
  });
  protected readonly isFavourite = computed(() => {
    const id = this.id();
    return id !== undefined && this.userState.favouriteCocktailIds().includes(id);
  });
  protected readonly rows = computed<IngredientRow[]>(() => {
    const cocktail = this.cocktail();
    if (!cocktail) {
      return [];
    }
    const missing = new Set(this.matcher.getMatch(cocktail.id)?.missingIngredientIds);
    return cocktail.ingredients.map((item) => ({
      id: item.ingredientId,
      name: this.ingredientService.getById(item.ingredientId)?.name ?? item.ingredientId,
      amount: formatAmount(item, { servings: this.servings(), units: this.settings.settings().units }),
      optional: item.optional === true,
      missing: missing.has(item.ingredientId),
    }));
  });

  /** For how many drinks the amounts are shown. The recipe itself is for one drink. */
  protected readonly servings = signal(1);
  protected readonly maxServings = MAX_SERVINGS;

  /** A rough estimate of the strength of one drink, from the alcohol of the ingredients. */
  protected readonly strength = computed(() => {
    const cocktail = this.cocktail();
    return cocktail ? estimateStrength(cocktail, (id) => this.ingredientService.getById(id)) : undefined;
  });
  protected readonly strengthText = computed(() => {
    const strength = this.strength();
    if (!strength) {
      return undefined;
    }
    if (strength.label === 'non-alcoholic') {
      return 'No alcohol';
    }
    const drinks = Math.round(strength.standardDrinks * 10) / 10;
    return `About ${Math.round(strength.abv)}% alcohol, ${drinks} standard ${drinks === 1 ? 'drink' : 'drinks'} (${strength.label})`;
  });

  /** The required ingredients the user lacks, as ids. */
  private readonly missingIds = computed(() => {
    const cocktail = this.cocktail();
    return cocktail ? (this.matcher.getMatch(cocktail.id)?.missingIngredientIds ?? []) : [];
  });
  protected readonly missingCount = computed(() => this.missingIds().length);
  protected readonly allMissingListed = computed(() => {
    const listed = new Set(this.userState.shoppingListIds());
    return this.missingIds().every((id) => listed.has(id));
  });

  /** How often the user made this cocktail, and when the last time was. */
  protected readonly made = computed(() => {
    const id = this.id();
    return id === undefined ? undefined : this.userState.cocktailMade()[id];
  });
  protected readonly note = computed(() => {
    const id = this.id();
    return id === undefined ? '' : (this.userState.cocktailNotes()[id] ?? '');
  });

  /** Cocktails made from similar ingredients. */
  protected readonly similar = computed(() => {
    const cocktail = this.cocktail();
    if (!cocktail) {
      return [];
    }
    const staples = new Set(
      this.ingredientService
        .ingredients()
        .filter((ingredient) => ingredient.staple)
        .map((ingredient) => ingredient.id),
    );
    return similarCocktails(cocktail, this.cocktailService.cocktails(), staples, SIMILAR_COUNT);
  });

  /** A message about the last share of the recipe, or undefined. */
  protected readonly shareMessage = signal<string | undefined>(undefined);

  /** The timer duration in seconds, or undefined when the cocktail has no timer (build, blend). */
  protected readonly duration = computed(() => {
    const cocktail = this.cocktail();
    return cocktail ? timerDuration(cocktail) : undefined;
  });
  /** The remaining seconds of this cocktail's timer, 0 when the time is up, undefined when it is not running. */
  protected readonly remaining = computed(() =>
    this.timer.cocktailId() === this.id() ? this.timer.remainingSeconds() : undefined,
  );
  protected readonly finished = computed(() => this.remaining() === 0);

  /** The file name of the user's photo of this cocktail, if there is one. */
  private readonly photoFileName = computed(() => {
    const id = this.id();
    return id === undefined ? undefined : this.userState.cocktailPhotos()[id];
  });
  /** The photo that was last loaded, with the file it came from, so a photo of another cocktail is never shown. */
  private readonly loadedPhoto = signal<{ fileName: string; url: string } | undefined>(undefined);
  protected readonly photoUrl = computed(() => {
    const loaded = this.loadedPhoto();
    return loaded?.fileName === this.photoFileName() ? loaded?.url : undefined;
  });
  protected readonly photoBusy = signal(false);
  /** True while the user is asked to confirm that the recipe is deleted. */
  protected readonly confirmingDelete = signal(false);
  /** A message about the last attempt to take a photo, or undefined. */
  protected readonly photoMessage = signal<string | undefined>(undefined);

  constructor() {
    addIcons({
      add,
      alarm,
      camera,
      cart,
      checkmarkCircle,
      createOutline,
      heart,
      heartOutline,
      remove,
      shareOutline,
      timerOutline,
      trashOutline,
    });
    // A timer belongs to the cocktail on screen. It is stopped when the page is left or another
    // cocktail is opened, so there is no vibration or stale time for a recipe the user no longer sees.
    effect(() => {
      this.id();
      this.timer.cancel();
      this.servings.set(1);
      this.confirmingDelete.set(false);
      this.shareMessage.set(undefined);
    });
    inject(DestroyRef).onDestroy(() => this.timer.cancel());
    // The photo is read from its file whenever the stored file name changes. The file name is empty
    // until the stored state is loaded, so this also waits for `loaded()`.
    effect(() => {
      const id = this.id();
      const fileName = this.photoFileName();
      this.photoMessage.set(undefined);
      if (id !== undefined && fileName !== undefined) {
        untracked(() => void this.showPhoto(id, fileName));
      }
    });
  }

  /** Ionic calls this when the page is navigated away from but kept in the stack. */
  ionViewWillLeave(): void {
    this.timer.cancel();
  }

  protected startTimer(): void {
    const cocktail = this.cocktail();
    if (cocktail) {
      this.timer.start(cocktail);
    }
  }

  protected cancelTimer(): void {
    this.timer.cancel();
  }

  protected formatTime(seconds: number): string {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  protected async takePhoto(): Promise<void> {
    const id = this.id();
    if (id === undefined || this.photoBusy()) {
      return;
    }
    this.photoBusy.set(true);
    this.photoMessage.set(undefined);
    try {
      const fileName = await this.camera.takePhoto(id);
      if (fileName !== undefined) {
        // Saving the reference may fail (blocked storage). The app keeps working with the in-memory state, so the error is ignored.
        await this.userState.setPhoto(id, fileName).catch(() => undefined);
      }
    } catch (error) {
      this.photoMessage.set(
        error instanceof CameraPermissionDeniedError
          ? 'The camera is not allowed. Allow camera access for MixMate in the settings of your phone, then try again.'
          : // The new file could not be written, and the previous photo is still there.
            'The photo could not be saved. Please try again.',
      );
    } finally {
      this.photoBusy.set(false);
    }
  }

  /** Loads the photo for the page. A file that is gone (deleted outside the app) removes the reference (DESIGN.md, section 12). */
  private async showPhoto(cocktailId: string, fileName: string): Promise<void> {
    const url = await this.camera.getPhotoUrl(fileName);
    if (url !== undefined) {
      this.loadedPhoto.set({ fileName, url });
    } else if (this.userState.cocktailPhotos()[cocktailId] === fileName) {
      await this.userState.setPhoto(cocktailId, null).catch(() => undefined);
    }
  }

  protected changeServings(step: number): void {
    this.servings.update((current) => Math.min(MAX_SERVINGS, Math.max(1, current + step)));
  }

  /** Puts the missing ingredients on the shopping list. */
  protected addMissingToList(): void {
    this.userState.addToShopping(this.missingIds()).catch(() => undefined);
  }

  protected markMade(): void {
    const id = this.id();
    if (id !== undefined) {
      this.userState.markMade(id).catch(() => undefined);
    }
  }

  /** Saves the note when the user leaves the text field. */
  protected saveNote(event: Event): void {
    const id = this.id();
    const value = (event.target as { value?: string | null } | null)?.value ?? '';
    if (id !== undefined && value !== this.note()) {
      this.userState.setNote(id, value).catch(() => undefined);
    }
  }

  protected async shareRecipe(): Promise<void> {
    const cocktail = this.cocktail();
    if (!cocktail) {
      return;
    }
    const lines: RecipeLine[] = this.rows().map((row) => ({ name: row.name, amount: row.amount, optional: row.optional }));
    const text = recipeText(cocktail.name, this.servings(), lines, cocktail.instructions);
    this.shareMessage.set(SHARE_MESSAGES[await this.share.shareText(cocktail.name, text)]);
  }

  /** Deletes a recipe of the user, with its favourite, note, count and photo reference. */
  protected async deleteRecipe(): Promise<void> {
    const cocktail = this.cocktail();
    if (!cocktail?.custom) {
      return;
    }
    this.timer.cancel();
    await this.recipes.remove(cocktail.id);
    await this.userState.forgetCocktail(cocktail.id).catch(() => undefined);
    await this.router.navigate(['/tabs/cocktails'], { replaceUrl: true });
  }

  protected toggleFavourite(): void {
    const id = this.id();
    if (id !== undefined) {
      // Saving may fail (blocked storage). The app keeps working with the in-memory state, so the error is ignored.
      this.userState.toggleFavourite(id).catch(() => undefined);
    }
  }
}

const SHARE_MESSAGES: Record<ShareResult, string | undefined> = {
  shared: undefined,
  cancelled: undefined,
  copied: 'The recipe was copied. You can paste it into a message or a note.',
  failed: 'The recipe could not be shared.',
};
