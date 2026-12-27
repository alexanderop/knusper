// Draws reusable anime-style ingredient stickers and saves them as src/ingredients/<name>.webp.
// Each name needs a src/ingredients/<name>.yaml with a `draw` line.
// Up to 9 ingredients are drawn on one sheet, which is then cut apart.
// Usage: pnpm ingredient:image <name> [<name> ...]   or   --missing for all without a picture
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { cutSheet } from './stickers.ts';
import { runAll, withImage } from './codex.ts';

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

const buildPrompt = (
  sheet: string[],
  columns: number,
) => `Square 1024x1024 sheet of ${sheet.length} separate food ingredient stickers in a ${columns}x${columns} grid of equal cells, filled left to right, top to bottom. Unused cells stay empty.

${sheet.map((name, index) => `Row ${Math.floor(index / columns) + 1}, column ${(index % columns) + 1}: ${prompts.get(name) ?? ''}`).join('\n')}

Style: hand-painted Japanese animated-film food art. Clean dark-brown ink outlines, soft cel shading, glossy highlights, warm saturated colours, light from the top-left. Every sticker has one even, thick, pure white die-cut border around the whole subject. Same drawing scale and line weight on every sticker.

Background: solid pure magenta #FF00FF everywhere, no gradient, no shadow, no grid lines. Each sticker is one connected shape, centred in its cell, fills about 70% of the cell, and never touches a neighbour or the sheet edge. No text, no letters, no labels, no faces, no hands.`;

const sheets = Array.from({ length: Math.ceil(names.length / 9) }, (_, index) => names.slice(index * 9, index * 9 + 9));
await runAll(sheets, async (sheet) => {
  const columns = Math.ceil(Math.sqrt(sheet.length));
  await withImage(buildPrompt(sheet, columns), async (file) => {
    await cutSheet(file, sheet, columns, DIR);
  });
});
