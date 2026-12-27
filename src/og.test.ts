import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { drawDishCard, OG_SIZE, ogPath } from './og';

describe('ogPath', () => {
  it.each([
    ['', 'og/de/home.jpg'],
    ['pantry/', 'og/de/pantry.jpg'],
    ['recipes/herby-falafel/', 'og/de/recipes/herby-falafel.jpg'],
    ['recipes/herby-falafel/cook/', 'og/de/recipes/herby-falafel.jpg'],
  ])('gives "%s" the picture %s', (page, expected) => {
    expect(ogPath('de', page)).toBe(expected);
  });
});

it('draws a picture in the size that chat apps expect', async () => {
  const card = { color: 'mint', title: 'Fish & <chips>', facts: ['15 min'] } as const;
  const picture = await drawDishCard({ ...card, facts: [...card.facts] }, 'src/recipes/herby-falafel.webp');
  expect(await sharp(picture).metadata()).toMatchObject({ format: 'jpeg', ...OG_SIZE });
});
