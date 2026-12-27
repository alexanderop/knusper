// Draws the anime-style picture for a recipe and saves it as src/recipes/<slug>.webp.
// The recipe's `imagePrompt` and `color` decide what it looks like.
// Usage: pnpm recipe:image <slug> [<slug> ...]
import { readFile } from 'node:fs/promises';
import { isColor, palette } from '../src/palette.ts';
import { matchBackdrop } from './backdrop.ts';
import { runAll, withImage } from './codex.ts';

const slugs = process.argv.slice(2);
if (slugs.length === 0) {
  console.error('Usage: pnpm recipe:image <slug> [<slug> ...]');
  process.exit(1);
}

const field = (yaml: string, name: string): string => {
  const value = yaml.match(new RegExp(`^${name}: (.+)$`, 'mu'))?.[1]?.trim();
  if (value === undefined || value === '') throw new Error(`"${name}" is missing`);
  return value;
};

const buildPrompt = (dish: string, hex: string) => `Square 1024x1024 anime food illustration. ${dish}.

Style: hand-painted Japanese animated-film food art. Clean dark-brown ink outlines, soft cel shading with painterly texture, glossy highlights, warm saturated colours, a little rising steam if the dish is hot. The food looks irresistible and is still recognisable as the real dish. Camera about 45 degrees from above. Seamless flat backdrop in ${hex}, the same colour to every edge, no gradient, no table line. Light from the top-left, one soft short shadow to the bottom-right. The dish is centred, fully visible, and takes up about 75% of the frame width with clear backdrop on all sides. No text, no logos, no people, no faces, no hands, no cutlery, no cloth, no other props.`;

await runAll(slugs, async (slug) => {
  const yaml = await readFile(`src/recipes/${slug}.yaml`, 'utf8');
  const color = field(yaml, 'color');
  if (!isColor(color)) throw new Error(`"${color}" is not in src/palette.ts`);
  const hex = palette[color];
  await withImage(buildPrompt(field(yaml, 'imagePrompt'), hex), async (file) => {
    const picture = await matchBackdrop(file, hex);
    await picture.webp({ quality: 82 }).toFile(`src/recipes/${slug}.webp`);
  });
  console.log(`✓ src/recipes/${slug}.webp`);
});
