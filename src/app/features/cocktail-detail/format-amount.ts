import { RecipeIngredient } from '../../core/models/cocktail';

const ML_PER_US_FLUID_OUNCE = 29.5735;

/**
 * The text for the amount of one recipe ingredient (SPEC "Units", DESIGN.md section 5).
 * An amount in ml is also shown in US fluid ounces with one decimal place ("30 ml (1 oz)").
 * Other units are shown as they are, and an ingredient without an amount shows only its unit ("top up").
 */
export function formatAmount(item: RecipeIngredient): string {
  if (item.amount === undefined) {
    return item.unit;
  }
  if (item.unit !== 'ml') {
    return `${item.amount} ${item.unit}`;
  }
  // Number to string drops a trailing ".0", so 1.0 becomes "1".
  const ounces = Math.round((item.amount / ML_PER_US_FLUID_OUNCE) * 10) / 10;
  return `${item.amount} ml (${ounces} oz)`;
}
