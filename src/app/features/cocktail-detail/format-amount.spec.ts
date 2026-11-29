import cocktailsJson from '../../../assets/data/cocktails.json';
import { Cocktail, RecipeIngredient } from '../../core/models/cocktail';
import { formatAmount } from './format-amount';

const ml = (amount: number): RecipeIngredient => ({ ingredientId: 'x', amount, unit: 'ml' });

describe('formatAmount', () => {
  describe('amounts in ml are also shown in US fluid ounces', () => {
    it('shows the examples from the design', () => {
      expect(formatAmount(ml(30))).toBe('30 ml (1 oz)');
      expect(formatAmount(ml(15))).toBe('15 ml (0.5 oz)');
      expect(formatAmount(ml(10))).toBe('10 ml (0.3 oz)');
      expect(formatAmount(ml(45))).toBe('45 ml (1.5 oz)');
      expect(formatAmount(ml(120))).toBe('120 ml (4.1 oz)');
    });

    // Expected values were worked out by hand (ml / 29.5735, one decimal), not with the formula of the code.
    const expectedByHand: Record<number, string> = {
      5: '5 ml (0.2 oz)', // 0.169
      7.5: '7.5 ml (0.3 oz)', // 0.254
      10: '10 ml (0.3 oz)', // 0.338
      12.5: '12.5 ml (0.4 oz)', // 0.423
      15: '15 ml (0.5 oz)', // 0.507
      20: '20 ml (0.7 oz)', // 0.676
      22.5: '22.5 ml (0.8 oz)', // 0.761
      25: '25 ml (0.8 oz)', // 0.845
      30: '30 ml (1 oz)', // 1.014
      40: '40 ml (1.4 oz)', // 1.353
      45: '45 ml (1.5 oz)', // 1.522
      50: '50 ml (1.7 oz)', // 1.691
      60: '60 ml (2 oz)', // 2.029
      75: '75 ml (2.5 oz)', // 2.536
      90: '90 ml (3 oz)', // 3.043
      100: '100 ml (3.4 oz)', // 3.381
      120: '120 ml (4.1 oz)', // 4.058
      150: '150 ml (5.1 oz)', // 5.072
    };

    it('gives the hand-worked result for every distinct ml amount in the dataset', () => {
      const amounts = new Set<number>();
      for (const cocktail of cocktailsJson as Cocktail[]) {
        for (const item of cocktail.ingredients) {
          if (item.unit === 'ml' && item.amount !== undefined) {
            amounts.add(item.amount);
          }
        }
      }

      // A new amount in the dataset must get an expected value here too.
      // The keys are sorted as numbers, because an object lists decimal keys such as 7.5 after the whole numbers.
      expect([...amounts].sort((a, b) => a - b)).toEqual(Object.keys(expectedByHand).map(Number).sort((a, b) => a - b));
      for (const amount of amounts) {
        expect(formatAmount(ml(amount))).toBe(expectedByHand[amount]);
      }
    });

    it('rounds to one decimal place at the .x5 boundaries', () => {
      // 0.05 oz is 1.478675 ml, so 1.47 ml is just below the boundary and 1.49 ml just above it.
      expect(formatAmount(ml(1.47))).toBe('1.47 ml (0 oz)');
      expect(formatAmount(ml(1.49))).toBe('1.49 ml (0.1 oz)');
      // 1.45 oz is 42.882575 ml.
      expect(formatAmount(ml(42.8))).toBe('42.8 ml (1.4 oz)');
      expect(formatAmount(ml(43))).toBe('43 ml (1.5 oz)');
    });

    it('drops a trailing ".0" and keeps a real decimal', () => {
      expect(formatAmount(ml(30))).toBe('30 ml (1 oz)');
      expect(formatAmount(ml(60))).toBe('60 ml (2 oz)');
      expect(formatAmount(ml(90))).toBe('90 ml (3 oz)');
      expect(formatAmount(ml(75))).toBe('75 ml (2.5 oz)');
    });

    it('handles a fractional ml amount', () => {
      expect(formatAmount(ml(7.5))).toBe('7.5 ml (0.3 oz)');
      expect(formatAmount(ml(2.5))).toBe('2.5 ml (0.1 oz)');
    });

    it('handles an amount of 0', () => {
      expect(formatAmount(ml(0))).toBe('0 ml (0 oz)');
    });
  });

  describe('other units', () => {
    it('are shown unchanged, without a conversion', () => {
      expect(formatAmount({ ingredientId: 'x', amount: 2, unit: 'dash' })).toBe('2 dash');
      expect(formatAmount({ ingredientId: 'x', amount: 1, unit: 'slice' })).toBe('1 slice');
      expect(formatAmount({ ingredientId: 'x', amount: 1, unit: 'piece' })).toBe('1 piece');
      expect(formatAmount({ ingredientId: 'x', amount: 2, unit: 'tsp' })).toBe('2 tsp');
      expect(formatAmount({ ingredientId: 'x', amount: 30, unit: 'splash' })).toBe('30 splash');
    });

    it('show only the unit when there is no amount', () => {
      expect(formatAmount({ ingredientId: 'x', unit: 'top up' })).toBe('top up');
      expect(formatAmount({ ingredientId: 'x', unit: 'as needed' })).toBe('as needed');
    });

    it('do not treat an ml unit without an amount as a number', () => {
      expect(formatAmount({ ingredientId: 'x', unit: 'ml' })).toBe('ml');
    });
  });
});

describe('formatAmount with servings and units', () => {
  const dash = (amount: number): RecipeIngredient => ({ ingredientId: 'x', amount, unit: 'dash' });

  it('multiplies the amount by the number of servings', () => {
    expect(formatAmount(ml(30), { servings: 2 })).toBe('60 ml (2 oz)');
    expect(formatAmount(ml(45), { servings: 4 })).toBe('180 ml (6.1 oz)');
    expect(formatAmount(ml(7.5), { servings: 3 })).toBe('22.5 ml (0.8 oz)');
    expect(formatAmount(dash(2), { servings: 3 })).toBe('6 dash');
  });

  it('does not change a recipe for one serving', () => {
    expect(formatAmount(ml(30), { servings: 1 })).toBe(formatAmount(ml(30)));
  });

  it('keeps an ingredient without an amount as it is, for any number of servings', () => {
    expect(formatAmount({ ingredientId: 'x', unit: 'top up' }, { servings: 4 })).toBe('top up');
  });

  it('shows only ml or only ounces when asked', () => {
    expect(formatAmount(ml(30), { units: 'ml' })).toBe('30 ml');
    expect(formatAmount(ml(30), { units: 'oz' })).toBe('1 oz');
    expect(formatAmount(ml(45), { units: 'oz', servings: 2 })).toBe('3 oz');
    expect(formatAmount(ml(30), { units: 'both' })).toBe('30 ml (1 oz)');
  });

  it('never converts other units', () => {
    expect(formatAmount(dash(2), { units: 'oz' })).toBe('2 dash');
    expect(formatAmount({ ingredientId: 'x', amount: 1, unit: 'slice' }, { units: 'ml' })).toBe('1 slice');
  });
});
