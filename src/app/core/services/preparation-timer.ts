import { Cocktail, PreparationMethod } from '../models/cocktail';

/** Used when the recipe sets no duration (SPEC, decided questions). Build and blend have no default. */
const DEFAULT_SECONDS: Partial<Record<PreparationMethod, number>> = { shake: 15, stir: 30 };

/**
 * The timer duration of a cocktail in seconds, or undefined when it has no timer (DESIGN.md, section 8).
 * It has no Angular or Capacitor dependencies, so it is unit-tested directly.
 */
export function timerDuration(cocktail: Cocktail): number | undefined {
  const own = cocktail.preparationTimeSeconds;
  if (own !== undefined && Number.isFinite(own) && own > 0) {
    return own;
  }
  return DEFAULT_SECONDS[cocktail.method];
}
