export interface BarPreset {
  id: string;
  name: string;
  description: string;
  ingredientIds: readonly string[];
}

/** Ready-made home bars, so that a new user can mark many ingredients with one tap. */
export const BAR_PRESETS: readonly BarPreset[] = [
  {
    id: 'starter',
    name: 'Starter bar',
    description: 'The basics of a small home bar.',
    ingredientIds: [
      'gin',
      'vodka',
      'rum',
      'whiskey',
      'tequila',
      'orange-liqueur',
      'sweet-vermouth',
      'dry-vermouth',
      'angostura-bitters',
      'simple-syrup',
      'lime',
      'lemon',
      'orange',
      'soda-water',
      'tonic-water',
      'cola',
    ],
  },
  {
    id: 'aperitivo',
    name: 'Aperitivo',
    description: 'Italian spritzes and bitter drinks.',
    ingredientIds: ['aperol', 'campari', 'sparkling-wine', 'sweet-vermouth', 'gin', 'soda-water', 'orange'],
  },
  {
    id: 'whiskey',
    name: 'Whiskey lover',
    description: 'Sours, old fashioneds and highballs.',
    ingredientIds: [
      'whiskey',
      'sweet-vermouth',
      'angostura-bitters',
      'simple-syrup',
      'lemon',
      'orange',
      'ginger-beer',
      'soda-water',
      'egg-white',
    ],
  },
];
