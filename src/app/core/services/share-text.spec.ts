import { recipeText, shoppingListText } from './share-text';

describe('shoppingListText', () => {
  it('puts one ingredient on each line under a title', () => {
    expect(shoppingListText(['Campari', 'Lime'])).toBe('Shopping list (MixMate)\n- Campari\n- Lime');
  });

  it('gives only the title for an empty list', () => {
    expect(shoppingListText([])).toBe('Shopping list (MixMate)');
  });
});

describe('recipeText', () => {
  const lines = [
    { name: 'Gin', amount: '30 ml (1 oz)', optional: false },
    { name: 'Orange', amount: '1 slice', optional: true },
  ];

  it('lists the ingredients and the numbered steps', () => {
    expect(recipeText('Negroni', 1, lines, ['Stir.', 'Strain.'])).toBe(
      [
        'Negroni',
        '',
        'Ingredients:',
        '- 30 ml (1 oz) Gin',
        '- 1 slice Orange (optional)',
        '',
        'Steps:',
        '1. Stir.',
        '2. Strain.',
        '',
        'Made with MixMate',
      ].join('\n'),
    );
  });

  it('names the number of drinks when it is more than one', () => {
    expect(recipeText('Negroni', 4, lines, ['Stir.']).split('\n')[0]).toBe('Negroni (4 drinks)');
    expect(recipeText('Negroni', 1, lines, ['Stir.']).split('\n')[0]).toBe('Negroni');
  });
});
