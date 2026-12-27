import { describe, expect, it } from 'vitest';
import { fitsCalories, isLowInProtein, sumNutrition, type Food } from './nutrition';

const food = (kcal: number, grams: Food['grams'] = {}): Food => ({ grams, nutrition: { kcal, protein: 10, carbs: 0, fat: 0, fiber: 0 } });

const foods = new Map([
  ['feta', food(276)],
  ['oil', food(824, { tsp: 5 })],
  ['onion', food(40, { piece: 110 })],
  ['salt', food(0)],
]);

describe('sumNutrition', () => {
  it('adds up all ingredients for one person', () => {
    const { perPerson, perIngredient } = sumNutrition(
      [
        { id: 'feta', item: { id: 'feta' }, amount: 100, unit: 'g' },
        { id: 'oil', item: { id: 'oil' }, amount: 2, unit: 'tsp' },
      ],
      4,
      foods,
    );
    expect(perIngredient.get('feta')).toBeCloseTo(69);
    expect(perIngredient.get('oil')).toBeCloseTo(20.6);
    expect(perPerson.kcal).toBeCloseTo(89.6);
    expect(perPerson.protein).toBeCloseTo(2.75);
  });

  it('prefers the weight given in the recipe', () => {
    const { perPerson } = sumNutrition([{ id: 'onion', item: { id: 'onion' }, amount: 1, unit: 'piece', grams: 70 }], 1, foods);
    expect(perPerson.kcal).toBeCloseTo(28);
  });

  it('counts only the edible part of a gram', () => {
    const { perPerson } = sumNutrition([{ id: 'feta', item: { id: 'feta' }, amount: 100, unit: 'g', grams: 0.5 }], 1, foods);
    expect(perPerson.kcal).toBeCloseTo(138);
  });

  it('lists ingredients without an amount, unless they have no calories', () => {
    const { uncounted } = sumNutrition(
      [
        { id: 'spray', item: { id: 'oil' } },
        { id: 'salt', item: { id: 'salt' } },
      ],
      1,
      foods,
    );
    expect(uncounted.map(({ id }) => id)).toEqual(['spray']);
  });

  it('says which file to fix', () => {
    expect(() => sumNutrition([{ id: 'x', item: { id: 'feta' }, amount: 1, unit: 'tbsp' }], 1, foods)).toThrow('src/ingredients/feta.yaml');
    expect(() => sumNutrition([{ id: 'x', item: { id: 'unknown' }, amount: 1, unit: 'g' }], 1, foods)).toThrow('unknown.yaml');
  });
});

describe('fitsCalories', () => {
  it('accepts real values and rejects contradictory ones', () => {
    expect(fitsCalories({ kcal: 276, protein: 15.4, carbs: 1.8, fat: 23, fiber: 0 })).toBe(true);
    expect(fitsCalories({ kcal: 1, protein: 17.8, carbs: 33.8, fat: 22.3, fiber: 0 })).toBe(false);
  });
});

it('calls everything below 25 g low in protein, rounded like on the page', () => {
  const meal = { kcal: 300, carbs: 0, fat: 0, fiber: 0 };
  expect(isLowInProtein({ ...meal, protein: 24.4 })).toBe(true);
  expect(isLowInProtein({ ...meal, protein: 24.6 })).toBe(false);
});
