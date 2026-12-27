import type { Unit } from './amount';

export const nutrients = ['kcal', 'protein', 'carbs', 'fat', 'fiber'] as const;
export type Nutrition = Record<(typeof nutrients)[number], number>;

/** Below this, a recipe has to say how to get more protein. In grams per person. */
const ENOUGH_PROTEIN = 25;

export const isLowInProtein = ({ protein }: Nutrition): boolean => Math.round(protein) < ENOUGH_PROTEIN;

export interface Food {
  /** Weight in grams of one unit. */
  grams: Partial<Record<Unit, number>>;
  /** Per 100 g. */
  nutrition: Nutrition;
}

interface Ingredient {
  id: string;
  item: { id: string };
  amount?: number | undefined;
  unit?: Unit | undefined;
  /** Edible weight of one unit when it differs from the food's own. Below 1 for a gram of meat with bones. */
  grams?: number | undefined;
}

/** Catches typos and bad database entries: calories have to match what protein, carbs, fat, and fibre add up to. */
export function fitsCalories({ kcal, protein, carbs, fat, fiber }: Nutrition): boolean {
  const expected = 4 * protein + 4 * carbs + 9 * fat + 2 * fiber;
  return Math.abs(expected - kcal) <= Math.max(20, kcal * 0.2);
}

const scale = (nutrition: Nutrition, factor: number): Nutrition => ({
  kcal: nutrition.kcal * factor,
  protein: nutrition.protein * factor,
  carbs: nutrition.carbs * factor,
  fat: nutrition.fat * factor,
  fiber: nutrition.fiber * factor,
});

function gramsOf({ item, amount, unit, grams }: Ingredient, food: Food): number | undefined {
  if (amount === undefined || unit === undefined) return undefined;
  const perUnit = grams ?? (unit === 'g' ? 1 : food.grams[unit]);
  if (perUnit === undefined) throw new Error(`Add the weight of one "${unit}" to "grams" in src/ingredients/${item.id}.yaml`);
  return amount * perUnit;
}

/** Adds up all ingredients. Every number is for one person. */
export function sumNutrition<T extends Ingredient>(ingredients: T[], servings: number, foods: ReadonlyMap<string, Food>) {
  const perPerson: Nutrition = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
  const perIngredient = new Map<string, number>();
  /** Ingredients with calories, but without an amount, such as "oil spray". */
  const uncounted: T[] = [];
  for (const ingredient of ingredients) {
    const food = foods.get(ingredient.item.id);
    if (!food) throw new Error(`src/ingredients/${ingredient.item.id}.yaml does not exist`);
    const grams = gramsOf(ingredient, food);
    if (grams === undefined) {
      if (food.nutrition.kcal > 0) uncounted.push(ingredient);
      continue;
    }
    const nutrition = scale(food.nutrition, grams / 100 / servings);
    perIngredient.set(ingredient.id, nutrition.kcal);
    for (const key of nutrients) perPerson[key] += nutrition[key];
  }
  return { perPerson, perIngredient, uncounted };
}
