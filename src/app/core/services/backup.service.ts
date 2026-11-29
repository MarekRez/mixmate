import { Service, inject } from '@angular/core';
import { buildBackup, parseBackup } from './backup';
import { SettingsService } from './settings.service';
import { UserStateService } from './user-state.service';

export type RestoreResult = { ok: true } | { ok: false; error: string };

/** Export and import of the user's data as a text file, so that it survives clearing the browser data (risk R4). */
@Service()
export class BackupService {
  private readonly userState = inject(UserStateService);
  private readonly settings = inject(SettingsService);

  /** The text of a backup file with the current data and settings. */
  async createBackup(): Promise<string> {
    await Promise.all([this.userState.ready, this.settings.ready]);
    return buildBackup(this.userState.backupData(), this.settings.settings());
  }

  /** Replaces the current data and settings with the content of a backup text. Nothing changes when it is not valid. */
  async restoreBackup(text: string): Promise<RestoreResult> {
    const parsed = parseBackup(text);
    if (!parsed.ok) {
      return parsed;
    }
    await this.userState.restore(parsed.data);
    await this.settings.restore(parsed.data['settings']);
    return { ok: true };
  }
}
