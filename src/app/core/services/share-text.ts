/** The texts that the app shares: the shopping list and a recipe. Plain text, so any app can take it. */

/** The shopping list as one ingredient per line. */
export function shoppingListText(names: readonly string[]): string {
  return ['Shopping list (MixMate)', ...names.map((name) => `- ${name}`)].join('\n');
}

export interface RecipeLine {
  name: string;
  /** The amount as it is shown, for example "30 ml (1 oz)". */
  amount: string;
  optional: boolean;
}

/** A recipe as text: the name, the number of drinks, the ingredients and the numbered steps. */
export function recipeText(name: string, servings: number, lines: readonly RecipeLine[], steps: readonly string[]): string {
  const header = servings > 1 ? `${name} (${servings} drinks)` : name;
  const ingredients = lines.map((line) => `- ${line.amount} ${line.name}${line.optional ? ' (optional)' : ''}`);
  const numbered = steps.map((step, index) => `${index + 1}. ${step}`);
  return [header, '', 'Ingredients:', ...ingredients, '', 'Steps:', ...numbered, '', 'Made with MixMate'].join('\n');
}
