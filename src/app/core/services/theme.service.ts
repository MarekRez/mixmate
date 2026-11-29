import { DOCUMENT } from '@angular/common';
import { Service, effect, inject } from '@angular/core';
import { ThemeMode } from '../models/settings';
import { SettingsService } from './settings.service';

/** Whether the dark palette is used for a theme choice, given the colour scheme of the phone. */
export function isDark(mode: ThemeMode, systemPrefersDark: boolean): boolean {
  return mode === 'dark' || (mode === 'system' && systemPrefersDark);
}

/** The class that turns on Ionic's dark palette (see `global.scss`). */
export const DARK_CLASS = 'ion-palette-dark';

/** Puts the dark palette on or off according to the theme setting and the colour scheme of the phone. */
@Service()
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly settings = inject(SettingsService);
  private readonly query = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');

  constructor() {
    effect(() => this.apply(this.settings.settings().theme));
    // "System" must follow the phone when it switches between light and dark.
    this.query?.addEventListener?.('change', () => this.apply(this.settings.settings().theme));
  }

  private apply(mode: ThemeMode): void {
    this.document.documentElement.classList.toggle(DARK_CLASS, isDark(mode, this.query?.matches ?? false));
  }
}
