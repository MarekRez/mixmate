import { Component, inject, signal } from '@angular/core';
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
  IonListHeader,
  IonSegment,
  IonSegmentButton,
  IonTextarea,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { copyOutline, downloadOutline, folderOpenOutline, trashOutline } from 'ionicons/icons';
import { ThemeMode, UnitMode } from '../../core/models/settings';
import { BackupService } from '../../core/services/backup.service';
import { CocktailService } from '../../core/services/cocktail.service';
import { CustomRecipesService } from '../../core/services/custom-recipes.service';
import { dayKey } from '../../core/services/cocktail-insights';
import { downloadText } from '../../core/services/file-download';
import { IngredientService } from '../../core/services/ingredient.service';
import { SettingsService } from '../../core/services/settings.service';
import { ShareService } from '../../core/services/share.service';
import { UserStateService } from '../../core/services/user-state.service';

const UNITS: readonly UnitMode[] = ['both', 'ml', 'oz'];
const THEMES: readonly ThemeMode[] = ['system', 'light', 'dark'];

/** Units, theme, keeping the screen awake, a backup of the user's data, and the photo credits. */
@Component({
  selector: 'app-settings',
  templateUrl: 'settings.page.html',
  styleUrl: 'settings.page.scss',
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonList,
    IonListHeader,
    IonItem,
    IonSegment,
    IonSegmentButton,
    IonToggle,
    IonButton,
    IonIcon,
    IonTextarea,
  ],
})
export class SettingsPage {
  private readonly settingsService = inject(SettingsService);
  private readonly backup = inject(BackupService);
  private readonly share = inject(ShareService);
  private readonly userState = inject(UserStateService);
  private readonly recipes = inject(CustomRecipesService);
  protected readonly cocktailCount = inject(CocktailService).cocktails().length;
  protected readonly ingredientCount = inject(IngredientService).search().length;

  protected readonly settings = this.settingsService.settings;
  protected readonly loaded = this.userState.loaded;
  /** A message about the last backup action: the text and whether it is an error. */
  protected readonly message = signal<{ text: string; error: boolean } | undefined>(undefined);
  protected readonly pastedText = signal('');
  protected readonly confirmingReset = signal(false);

  constructor() {
    addIcons({ copyOutline, downloadOutline, folderOpenOutline, trashOutline });
  }

  protected setUnits(event: Event): void {
    const value = (event as CustomEvent<{ value?: unknown }>).detail.value;
    const units = UNITS.find((unit) => unit === value);
    if (units) {
      void this.settingsService.update({ units });
    }
  }

  protected setTheme(event: Event): void {
    const value = (event as CustomEvent<{ value?: unknown }>).detail.value;
    const theme = THEMES.find((mode) => mode === value);
    if (theme) {
      void this.settingsService.update({ theme });
    }
  }

  protected setKeepAwake(event: Event): void {
    const checked = (event as CustomEvent<{ checked?: boolean }>).detail.checked;
    void this.settingsService.update({ keepAwake: checked === true });
  }

  protected async downloadBackup(): Promise<void> {
    downloadText(`mixmate-backup-${dayKey(new Date())}.json`, await this.backup.createBackup());
    this.message.set({ text: 'The backup file was saved. Keep it in a safe place.', error: false });
  }

  protected async copyBackup(): Promise<void> {
    const result = await this.share.copyText(await this.backup.createBackup());
    this.message.set(
      result === 'copied'
        ? { text: 'The backup was copied. Paste it into a note or a message to keep it.', error: false }
        : { text: 'The backup could not be copied.', error: true },
    );
  }

  /** Restores from the file the user picked. */
  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) {
      await this.restore(await file.text());
    }
  }

  protected onPasted(event: Event): void {
    this.pastedText.set((event.target as { value?: string | null } | null)?.value ?? '');
  }

  protected async restorePasted(): Promise<void> {
    await this.restore(this.pastedText());
  }

  protected async resetData(): Promise<void> {
    this.confirmingReset.set(false);
    await this.recipes.clear();
    await this.userState.resetAll();
    this.message.set({
      text: 'Your ingredients, favourites, shopping list, notes and own recipes were deleted.',
      error: false,
    });
  }

  private async restore(text: string): Promise<void> {
    const result = await this.backup.restoreBackup(text);
    this.message.set(
      result.ok
        ? { text: 'The backup was restored.', error: false }
        : { text: result.error, error: true },
    );
  }
}
