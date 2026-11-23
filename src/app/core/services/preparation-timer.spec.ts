import { Cocktail } from '../models/cocktail';
import { timerDuration } from './preparation-timer';

function cocktail(method: Cocktail['method'], preparationTimeSeconds?: number): Cocktail {
  return { id: 'test', name: 'Test', image: '', method, ingredients: [], instructions: [], preparationTimeSeconds };
}

describe('timerDuration (feature 5.1)', () => {
  it('defaults to 15 seconds for shake', () => {
    expect(timerDuration(cocktail('shake'))).toBe(15);
  });

  it('defaults to 30 seconds for stir', () => {
    expect(timerDuration(cocktail('stir'))).toBe(30);
  });

  it('offers no timer for build and blend without a duration', () => {
    expect(timerDuration(cocktail('build'))).toBeUndefined();
    expect(timerDuration(cocktail('blend'))).toBeUndefined();
  });

  it('uses the duration of the recipe instead of the default', () => {
    expect(timerDuration(cocktail('shake', 20))).toBe(20);
    expect(timerDuration(cocktail('stir', 45))).toBe(45);
  });

  it('offers a timer for build and blend when the recipe sets a duration', () => {
    expect(timerDuration(cocktail('build', 60))).toBe(60);
    expect(timerDuration(cocktail('blend', 10))).toBe(10);
  });

  it('ignores a duration that is not a positive number and uses the default', () => {
    expect(timerDuration(cocktail('shake', 0))).toBe(15);
    expect(timerDuration(cocktail('stir', -5))).toBe(30);
    expect(timerDuration(cocktail('build', 0))).toBeUndefined();
    expect(timerDuration(cocktail('build', Number.NaN))).toBeUndefined();
  });
});
