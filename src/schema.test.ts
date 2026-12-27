import { expect, it } from 'vitest';
import { extractRecipe } from '../scripts/schema-org';
import { asScript, recipeSchema } from './schema';

it('can be read by a recipe reader', () => {
  const schema = recipeSchema({
    lang: 'en',
    title: 'Soup </script>',
    summary: 'Warm.',
    image: 'https://example.com/soup.jpg',
    source: 'https://example.com/soup',
    diet: 'vegan',
    course: 'Main',
    method: 'Stove',
    servings: 4,
    time: { prep: 10, rest: 60, cook: 20 },
    nutrition: { kcal: 99.6, protein: 1, carbs: 2, fat: 3, fiber: 4 },
    ingredients: ['400 g carrots'],
    steps: [{ title: 'Boil', text: 'Boil the carrots.' }],
  });
  expect(extractRecipe(`<script type="application/ld+json">${asScript(schema)}</script>`)).toMatchObject({
    name: 'Soup </script>',
    yield: '4',
    prepTime: 'PT10M',
    cookTime: 'PT20M',
    totalTime: 'PT90M',
    ingredients: ['400 g carrots'],
    steps: ['Boil the carrots.'],
    nutrition: { calories: '100 kcal' },
  });
});
