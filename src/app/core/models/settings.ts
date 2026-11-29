/** How amounts in ml are shown: both ("30 ml (1 oz)"), only in ml, or only in ounces. */
export type UnitMode = 'both' | 'ml' | 'oz';

/** The colour theme: follow the phone, or always light or dark. */
export type ThemeMode = 'system' | 'light' | 'dark';

export interface Settings {
  units: UnitMode;
  theme: ThemeMode;
  /** Keep the screen on while a preparation timer runs. */
  keepAwake: boolean;
}

export const DEFAULT_SETTINGS: Settings = { units: 'both', theme: 'system', keepAwake: true };
