import { describe, expect, it } from 'vitest';
import { rankProducts, toProduct } from './open-food-facts.ts';

const raw = (code: string, kcal: number, fat: number) => ({
  code,
  product_name: ['Feta'],
  nutriments: { 'energy-kcal_100g': kcal, proteins_100g: 15, carbohydrates_100g: 1, fat_100g: fat, fiber_100g: 0 },
});

describe('toProduct', () => {
  it('reads a complete product', () => {
    expect(toProduct(raw('1', 271.04, 23))).toEqual({
      code: '1',
      name: 'Feta',
      nutrition: { kcal: 271, protein: 15, carbs: 1, fat: 23, fiber: 0 },
      hasFiber: true,
    });
  });

  it('ignores products with missing or contradictory values', () => {
    expect(toProduct({ code: '1', nutriments: { 'energy-kcal_100g': 100 } })).toBeUndefined();
    expect(toProduct({ code: '1' })).toBeUndefined();
    expect(toProduct(raw('1', 0, 23))).toBeUndefined();
    expect(toProduct(raw('1', 20, 23))).toBeUndefined();
  });
});

it('puts the most typical product first', () => {
  const products = [raw('low', 200, 15), raw('typical', 271, 23), raw('high', 340, 31)]
    .map(toProduct)
    .filter((product) => product !== undefined);
  expect(rankProducts(products)[0]?.code).toBe('typical');
});
