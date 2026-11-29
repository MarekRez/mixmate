import { RecipeIngredient } from '../../core/models/cocktail';

const ML_PER_US_FLUID_OUNCE = 29.5735;

/** How amounts in ml are shown: both ("30 ml (1 oz)"), only in ml, or only in ounces. */
export type UnitMode = 'both' | 'ml' | 'oz';

export interface AmountOptions {
  /** The number of drinks the recipe is made for. The recipe amounts are for one drink. */
  servings?: number;
  units?: UnitMode;
}

/** Amount multiplied by the number of servings, without floating-point noise (7.5 x 3 = 22.5). */
export function scaleAmount(amount: number, servings = 1): number {
  return Math.round(amount * servings * 100) / 100;
}

/**
 * The text for the amount of one recipe ingredient (SPEC "Units", DESIGN.md section 5).
 * An amount in ml is also shown in US fluid ounces with one decimal place ("30 ml (1 oz)"), unless
 * the user chose only ml or only ounces. Other units are shown as they are, and an ingredient
 * without an amount shows only its unit ("top up"). The amount is multiplied by the number of servings.
 */
export function formatAmount(item: RecipeIngredient, options: AmountOptions = {}): string {
  if (item.amount === undefined) {
    return item.unit;
  }
  const amount = scaleAmount(item.amount, options.servings);
  if (item.unit !== 'ml') {
    return `${amount} ${item.unit}`;
  }
  // Number to string drops a trailing ".0", so 1.0 becomes "1".
  const ounces = Math.round((amount / ML_PER_US_FLUID_OUNCE) * 10) / 10;
  switch (options.units ?? 'both') {
    case 'ml':
      return `${amount} ml`;
    case 'oz':
      return `${ounces} oz`;
    default:
      return `${amount} ml (${ounces} oz)`;
  }
}
