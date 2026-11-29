import { Settings } from '../models/settings';
import { CustomRecipesData } from './custom-recipes.service';
import { UserBackupData } from '../models/user-state';

/** The content of a backup file. The ids and values are checked again when it is restored. */
export interface BackupFile {
  app: 'mixmate';
  version: 1;
  exportedAt: string;
  /** The recipes of the user are missing in backups made before they existed. */
  data: UserBackupData & { settings: Settings } & Partial<CustomRecipesData>;
}

export type ParsedBackup = { ok: true; data: Record<string, unknown> } | { ok: false; error: string };

/** Builds the text of a backup file. */
export function buildBackup(
  data: UserBackupData,
  settings: Settings,
  now = new Date(),
  recipes?: CustomRecipesData,
): string {
  const file: BackupFile = {
    app: 'mixmate',
    version: 1,
    exportedAt: now.toISOString(),
    data: { ...data, settings, ...recipes },
  };
  return JSON.stringify(file, null, 2);
}

/** Reads the text of a backup file. It only checks the frame: what is inside is cleaned when it is restored. */
export function parseBackup(text: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This is not a MixMate backup: the text is not valid JSON.' };
  }
  const file = raw as Partial<BackupFile> | null;
  if (typeof file !== 'object' || file === null || file.app !== 'mixmate') {
    return { ok: false, error: 'This is not a MixMate backup.' };
  }
  if (file.version !== 1) {
    return { ok: false, error: 'This backup was made by a newer version of MixMate.' };
  }
  if (typeof file.data !== 'object' || file.data === null || Array.isArray(file.data)) {
    return { ok: false, error: 'The backup has no data.' };
  }
  return { ok: true, data: file.data as Record<string, unknown> };
}
