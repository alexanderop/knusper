import { expect, it } from 'vitest';
import { extractRecipe } from './schema-org.ts';

const page = (...blocks: string[]) => blocks.map((block) => `<script type="application/ld+json">${block}</script>`).join('\n');

it('finds the recipe inside a graph, next to broken blocks, and flattens its sections', () => {
  const recipe = {
    '@type': ['Recipe'],
    name: 'Soup',
    author: { name: 'Ada' },
    recipeInstructions: [{ '@type': 'HowToSection', itemListElement: [{ text: 'Chop' }, { text: 'Boil' }] }, 'Eat'],
  };
  const html = page('{broken', JSON.stringify({ '@graph': [{ '@type': 'WebPage' }, recipe] }));
  expect(extractRecipe(html)).toMatchObject({ name: 'Soup', author: ['Ada'], steps: ['Chop', 'Boil', 'Eat'] });
});

it('returns nothing for a page without a recipe', () => {
  expect(extractRecipe('<p>Hello</p>')).toBeUndefined();
});
