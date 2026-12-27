import { runAll, withImage } from './codex.ts';
import { cutSheet } from './stickers.ts';

const PER_SHEET = 9;

export interface Sticker {
  /** File name without the ending. */
  name: string;
  /** What the picture shows. */
  draw: string;
}

const buildPrompt = (
  subject: string,
  sheet: Sticker[],
  columns: number,
) => `Square 1024x1024 sheet of ${sheet.length} separate ${subject} stickers in a ${columns}x${columns} grid of equal cells, filled left to right, top to bottom. Unused cells stay empty.

${sheet.map(({ draw }, index) => `Row ${Math.floor(index / columns) + 1}, column ${(index % columns) + 1}: ${draw}`).join('\n')}

Style: hand-painted Japanese animated-film food art. Clean dark-brown ink outlines, soft cel shading, glossy highlights, warm saturated colours, light from the top-left. Every sticker has one even, thick, pure white die-cut border around the whole subject. Same drawing scale and line weight on every sticker.

Background: solid pure magenta #FF00FF everywhere, no gradient, no shadow, no grid lines. Each sticker is one connected shape, centred in its cell, fills about 70% of the cell, and never touches a neighbour or the sheet edge. No text, no letters, no labels, no faces, no hands.`;

/** Draws the stickers together on sheets, so they look alike, and saves one file per sticker. */
export async function drawStickers(subject: string, stickers: Sticker[], directory: string): Promise<void> {
  const sheets = Array.from({ length: Math.ceil(stickers.length / PER_SHEET) }, (_, index) =>
    stickers.slice(index * PER_SHEET, (index + 1) * PER_SHEET),
  );
  await runAll(sheets, async (sheet) => {
    const columns = Math.ceil(Math.sqrt(sheet.length));
    await withImage(buildPrompt(subject, sheet, columns), async (file) => {
      const names = sheet.map(({ name }) => name);
      await cutSheet(file, names, columns, directory);
    });
  });
}
