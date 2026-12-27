// Draws the icons of the site and saves them as src/assets/icons/<name>.webp.
// The icons of one set share a sheet, so they are always drawn again together.
// Usage: pnpm icon:image <set> [<set> ...]   with the sets "filters" and "details"
import { mkdir } from 'node:fs/promises';
import { drawStickers, type Sticker } from './sheet.ts';

const DIR = 'src/assets/icons';

const sets = new Map<string, Sticker[]>([
  [
    'filters',
    [
      { name: 'all', draw: 'a round cream plate seen from above with a fork and a knife crossed on top of it' },
      { name: 'meat', draw: 'one big roasted chicken drumstick with a bone end' },
      { name: 'fish', draw: 'one whole plump blue fish, side view, tail to the right, as raw food' },
      { name: 'vegetarian', draw: 'one fat orange carrot with a green leafy top, diagonal' },
      { name: 'vegan', draw: 'a sprout with two big glossy green leaves' },
      { name: 'quick', draw: 'a round red mechanical kitchen timer with a cream dial and one hand, no numbers' },
      { name: 'main', draw: 'a deep blue bowl heaped with spaghetti, tomato sauce, and one basil leaf' },
      { name: 'side', draw: 'a small wooden bowl of green salad with two cherry tomato halves' },
      { name: 'snack', draw: 'one round chocolate chip cookie with a bite taken out' },
    ],
  ],
  [
    'details',
    [
      { name: 'prep', draw: 'a chef knife with a wooden handle lying diagonally on a small wooden cutting board' },
      { name: 'rest', draw: 'a wooden hourglass with golden sand' },
      { name: 'cook', draw: 'one round orange and yellow flame' },
      { name: 'storage', draw: 'a glass food storage box with a blue lid, filled with red and green vegetables' },
      { name: 'reheat', draw: 'a black frying pan with a wooden handle and two curls of steam attached to it' },
      { name: 'freeze', draw: 'one chunky light blue snowflake with thick arms' },
      { name: 'swap', draw: 'two thick curved arrows, one green and one orange, chasing each other in a circle' },
      { name: 'surprise', draw: 'one chunky red dice with white dots, seen from a corner' },
      { name: 'nothing', draw: 'an empty cream plate seen from above with a few bread crumbs and a small lettuce leaf on it' },
    ],
  ],
]);

const chosen = process.argv.slice(2).map((name) => sets.get(name));
const stickers = chosen.flatMap((set) => set ?? []);
if (stickers.length === 0 || chosen.includes(undefined)) {
  console.error(`Usage: pnpm icon:image <set>, with one of these sets: ${[...sets.keys()].join(', ')}`);
  process.exit(1);
}
await mkdir(DIR, { recursive: true });
// Every set has exactly nine icons, so each one fills its own sheet.
await drawStickers('bold, very simple kitchen icon (chunky shapes, few details, easy to recognise at 40 pixels)', stickers, DIR);
