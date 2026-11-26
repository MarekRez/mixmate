import { NgOptimizedImage } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonList,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alarm, camera, heart, heartOutline, timerOutline } from 'ionicons/icons';
import { RecipeIngredient } from '../../core/models/cocktail';
import { CameraPermissionDeniedError, CameraService } from '../../core/services/camera.service';
import { CocktailMatcherService } from '../../core/services/cocktail-matcher.service';
import { CocktailService } from '../../core/services/cocktail.service';
import { IngredientService } from '../../core/services/ingredient.service';
import { timerDuration } from '../../core/services/preparation-timer';
import { PreparationTimerService } from '../../core/services/preparation-timer.service';
import { UserStateService } from '../../core/services/user-state.service';

interface IngredientRow {
  id: string;
  name: string;
  /** "30 ml", or only the unit when there is no amount ("top up"). */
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
  ],
})
export class CocktailDetailPage {
  private readonly cocktailService = inject(CocktailService);
  private readonly ingredientService = inject(IngredientService);
  private readonly matcher = inject(CocktailMatcherService);
  private readonly userState = inject(UserStateService);
  private readonly timer = inject(PreparationTimerService);
  private readonly camera = inject(CameraService);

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
      amount: formatAmount(item),
      optional: item.optional === true,
      missing: missing.has(item.ingredientId),
    }));
  });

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
  /** A message about the last attempt to take a photo, or undefined. */
  protected readonly photoMessage = signal<string | undefined>(undefined);

  constructor() {
    addIcons({ alarm, camera, heart, heartOutline, timerOutline });
    // A timer belongs to the cocktail on screen. It is stopped when the page is left or another
    // cocktail is opened, so there is no vibration or stale time for a recipe the user no longer sees.
    effect(() => {
      this.id();
      this.timer.cancel();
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

  protected toggleFavourite(): void {
    const id = this.id();
    if (id !== undefined) {
      // Saving may fail (blocked storage). The app keeps working with the in-memory state, so the error is ignored.
      this.userState.toggleFavourite(id).catch(() => undefined);
    }
  }
}

function formatAmount(item: RecipeIngredient): string {
  return item.amount === undefined ? item.unit : `${item.amount} ${item.unit}`;
}
