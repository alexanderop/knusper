import { expect, it } from 'vitest';
import { averageToBuy, basicsOf, countRecipes } from './pantry';

const recipes = [
  ['salt', 'oil', 'salt', 'cod'],
  ['salt', 'oil', 'tofu', 'parsley'],
  ['salt', 'honey', 'parsley'],
];

it('counts an ingredient once per recipe', () => {
  expect(countRecipes(recipes).get('salt')).toBe(3);
});

it('lists lasting ingredients that several recipes need, most used first', () => {
  expect(basicsOf(recipes, new Set(['oil', 'salt', 'honey']))).toEqual([
    { id: 'salt', count: 3 },
    { id: 'oil', count: 2 },
  ]);
});

it('says how much is left to buy', () => {
  expect(averageToBuy(recipes, new Set(['salt', 'oil']))).toBe(2);
  expect(averageToBuy(recipes, new Set())).toBe(3);
});
