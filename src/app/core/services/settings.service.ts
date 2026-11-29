import { Service, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { DEFAULT_SETTINGS, Settings, ThemeMode, UnitMode } from '../models/settings';

const SETTINGS_KEY = 'settings';
const UNIT_MODES: readonly UnitMode[] = ['both', 'ml', 'oz'];
const THEME_MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];

/** Keeps the known values of a stored settings object. Anything else falls back to the default. */
export function toSettings(raw: unknown): Settings {
  const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  return {
    units: UNIT_MODES.find((mode) => mode === data['units']) ?? DEFAULT_SETTINGS.units,
    theme: THEME_MODES.find((mode) => mode === data['theme']) ?? DEFAULT_SETTINGS.theme,
    keepAwake: typeof data['keepAwake'] === 'boolean' ? data['keepAwake'] : DEFAULT_SETTINGS.keepAwake,
  };
}

/** The user's preferences on this device: units, theme and keeping the screen awake. Saved to Capacitor Preferences. */
@Service()
export class SettingsService {
  private readonly current = signal<Settings>(DEFAULT_SETTINGS);

  readonly settings = this.current.asReadonly();

  /** Resolves when the stored settings are loaded. Until then the defaults are used. */
  readonly ready: Promise<void> = this.load();

  /** Changes some of the settings and saves them. Saving may fail (blocked storage): the new values still apply. */
  async update(change: Partial<Settings>): Promise<void> {
    await this.ready;
    this.current.set(toSettings({ ...this.current(), ...change }));
    await this.save();
  }

  /** Replaces the settings with the ones of a backup. */
  async restore(raw: unknown): Promise<void> {
    await this.ready;
    this.current.set(toSettings(raw));
    await this.save();
  }

  private async load(): Promise<void> {
    try {
      const { value } = await Preferences.get({ key: SETTINGS_KEY });
      this.current.set(toSettings(value === null ? undefined : JSON.parse(value)));
    } catch {
      this.current.set(DEFAULT_SETTINGS);
    }
  }

  private async save(): Promise<void> {
    await Preferences.set({ key: SETTINGS_KEY, value: JSON.stringify(this.current()) });
  }
}
