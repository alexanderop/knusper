import type { Lang } from './i18n';
import type { Nutrition } from './nutrition';

interface Details {
  lang: Lang;
  title: string;
  summary: string;
  /** Full addresses. */
  image: string;
  source: string;
  diet: string;
  course: string;
  method: string;
  servings: number;
  time: { prep: number; rest?: number | undefined; cook?: number | undefined };
  /** For one person. */
  nutrition: Nutrition;
  ingredients: string[];
  steps: { title: string; text: string }[];
}

const diets = new Map([
  ['vegan', 'https://schema.org/VeganDiet'],
  ['vegetarian', 'https://schema.org/VegetarianDiet'],
]);

const duration = (minutes: number) => `PT${minutes}M`;
const grams = (amount: number) => `${Math.round(amount)} g`;

/** The recipe in the format that search engines and recipe apps read (https://schema.org/Recipe). */
export function recipeSchema(recipe: Details) {
  const { time, nutrition } = recipe;
  return {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.title,
    description: recipe.summary,
    inLanguage: recipe.lang,
    image: [recipe.image],
    author: { '@type': 'Organization', name: 'Knusper' },
    isBasedOn: recipe.source,
    recipeYield: String(recipe.servings),
    recipeCategory: recipe.course,
    cookingMethod: recipe.method,
    suitableForDiet: diets.get(recipe.diet),
    prepTime: duration(time.prep),
    cookTime: time.cook === undefined ? undefined : duration(time.cook),
    totalTime: duration(time.prep + (time.rest ?? 0) + (time.cook ?? 0)),
    nutrition: {
      '@type': 'NutritionInformation',
      calories: `${Math.round(nutrition.kcal)} kcal`,
      proteinContent: grams(nutrition.protein),
      carbohydrateContent: grams(nutrition.carbs),
      fatContent: grams(nutrition.fat),
      fiberContent: grams(nutrition.fiber),
    },
    recipeIngredient: recipe.ingredients,
    recipeInstructions: recipe.steps.map(({ title, text }) => ({ '@type': 'HowToStep', name: title, text })),
  };
}

/** A "<" could end the script tag early, so it is written as an escape. */
export const asScript = (data: unknown): string => JSON.stringify(data).replaceAll('<', String.raw`\u003c`);
