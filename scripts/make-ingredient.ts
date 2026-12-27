// Draws reusable anime-style ingredient stickers and saves them as src/ingredients/<name>.webp.
// Each name needs a src/ingredients/<name>.yaml with a `draw` line.
// Up to 9 ingredients are drawn on one sheet, which is then cut apart.
// Usage: pnpm ingredient:image <name> [<name> ...]   or   --missing for all without a picture
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { drawStickers } from './sheet.ts';

const DIR = 'src/ingredients';
const files = (await readdir(DIR)).filter((name) => name.endsWith('.yaml'));
const texts = await Promise.all(files.map((file) => readFile(`${DIR}/${file}`, 'utf8')));
const prompts = new Map<string, string>();
for (const [index, file] of files.entries()) {
  const draw = /^draw: (.+)$/mu.exec(texts[index] ?? '')?.[1];
  if (draw !== undefined) prompts.set(file.replace('.yaml', ''), draw);
}

const args = process.argv.slice(2);
const names = args.includes('--missing') ? [...prompts.keys()].filter((name) => !existsSync(`${DIR}/${name}.webp`)) : args;
const unknown = names.filter((name) => !prompts.has(name));
if (unknown.length > 0) {
  console.error(`These have no ${DIR}/<name>.yaml with a \`draw\` line: ${unknown.join(', ')}`);
  process.exit(1);
}
if (names.length === 0) {
  console.log('Nothing to draw.');
  process.exit(0);
}

await drawStickers(
  'food ingredient',
  names.map((name) => ({ name, draw: prompts.get(name) ?? '' })),
  DIR,
);
