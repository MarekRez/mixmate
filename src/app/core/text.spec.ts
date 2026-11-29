import { normalizeText } from './text';

describe('normalizeText', () => {
  it('lower-cases and trims', () => {
    expect(normalizeText('  GIN Fizz ')).toBe('gin fizz');
  });

  it('removes accents', () => {
    expect(normalizeText('Piña Colada')).toBe('pina colada');
    expect(normalizeText('Kahlúa')).toBe('kahlua');
    expect(normalizeText('Crème de mûre')).toBe('creme de mure');
  });

  it('leaves plain text alone', () => {
    expect(normalizeText('')).toBe('');
    expect(normalizeText('old fashioned')).toBe('old fashioned');
  });
});
