import path from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';
import type { Lang } from './i18n';
import { palette, type Color } from './palette';

/** The size that chat apps and social networks expect. */
export const OG_SIZE = { width: 1200, height: 630 };

const INK = '#17201a';
const LED = '#ffd65c';
const MARGIN = 64;
const FONT_FILE = path.resolve('src/assets/fonts/sofia-sans-extra-condensed-800.ttf');
// The comma ends the family name. Without it, "Extra Condensed" counts as a style and another font is used.
const FONT = 'Sofia Sans Extra Condensed,';
const BRAND_SIZE = 72;
/** "Knusper" is wider than this in every fallback font. */
const MAX_BRAND_WIDTH = 200;

// On a Mac, sharp only reads a font file with the text engine that it also uses on Linux.
process.env['PANGOCAIRO_BACKEND'] = 'fontconfig';

/** Address of the preview picture for a page. Cooking mode shares the one of its recipe. */
export const ogPath = (lang: Lang, page: string): string =>
  `og/${lang}/${page.replace(/(?:cook)?\/$/u, '').replace(/\/$/u, '') || 'home'}.jpg`;

const escapeMarkup = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

async function drawText(text: string, color: string, size: number, width?: number) {
  const { data, info } = await sharp({
    text: {
      text: `<span foreground="${color}" line_height="0.68">${escapeMarkup(text)}</span>`,
      font: `${FONT} ${size}`,
      fontfile: FONT_FILE,
      dpi: 72,
      rgba: true,
      ...(width !== undefined && { width }),
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { input: data, width: info.width, height: info.height };
}

async function drawBrand(text: string) {
  const { width } = await drawText('Knusper', INK, BRAND_SIZE);
  if (width > MAX_BRAND_WIDTH) throw new Error(`The font ${FONT_FILE} was not used for the preview pictures`);
  return drawText(text, INK, text === 'Knusper' ? BRAND_SIZE : 62);
}

/** Draws a title as large as it fits into the box. */
async function drawTitle(text: string, width: number, height: number, size = 190): Promise<Awaited<ReturnType<typeof drawText>>> {
  const title = await drawText(text, INK, size, width);
  return (title.width <= width && title.height <= height) || size <= 60 ? title : drawTitle(text, width, height, size - 6);
}

const rounded = (width: number, height: number, radius: number, fill: string) =>
  Buffer.from(`<svg width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="${radius}" fill="${fill}"/></svg>`);

/** Fades the edges like on the site, because the backdrop of a dish differs a little from the plain color. */
async function dish(file: string, size: number): Promise<Buffer> {
  const stops = '<stop offset="0" stop-opacity="0"/><stop offset=".09"/><stop offset=".91"/><stop offset="1" stop-opacity="0"/>';
  const fade = (direction: string) =>
    Buffer.from(
      `<svg width="${size}" height="${size}"><linearGradient id="f" ${direction}>${stops}</linearGradient><rect width="${size}" height="${size}" fill="url(#f)"/></svg>`,
    );
  const faded = await sharp(file)
    .resize(size, size)
    .ensureAlpha()
    .composite([{ input: fade('x2="1"'), blend: 'dest-in' }])
    .png()
    .toBuffer();
  return sharp(faded)
    .composite([{ input: fade('x2="0" y2="1"'), blend: 'dest-in' }])
    .png()
    .toBuffer();
}

interface Card {
  color: Color;
  /** Small line above the title. */
  brand?: string;
  title: string;
  /** Short facts in the dark panel. */
  facts: string[];
  picture: OverlayOptions[];
}

async function draw({ color, brand: name = 'Knusper', title, facts, picture }: Card): Promise<Buffer> {
  const [brand, heading, line] = await Promise.all([drawBrand(name), drawTitle(title, 500, 270), drawText(facts.join('  ·  '), LED, 50)]);
  const panel = { width: line.width + 48, height: line.height + 40 };
  const top = OG_SIZE.height - MARGIN - panel.height;
  const free = top - MARGIN - brand.height;
  return sharp({ create: { ...OG_SIZE, channels: 3, background: palette[color] } })
    .composite([
      ...picture,
      { input: brand.input, left: MARGIN, top: MARGIN },
      { input: heading.input, left: MARGIN, top: Math.round(MARGIN + brand.height + (free - heading.height) / 2) },
      { input: rounded(panel.width, panel.height, 24, INK), left: MARGIN, top },
      { input: line.input, left: MARGIN + 24, top: top + 20 },
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
}

/** One dish, large on its own color. */
export async function drawDishCard(card: Omit<Card, 'picture'>, file: string): Promise<Buffer> {
  return draw({ ...card, picture: [{ input: await dish(file, OG_SIZE.height), left: OG_SIZE.width - OG_SIZE.height, top: 0 }] });
}

/** Nine dishes as colored tiles, like on the start page. */
export async function drawTilesCard(card: Omit<Card, 'picture'>, tiles: { file: string; color: Color }[]): Promise<Buffer> {
  const size = OG_SIZE.height / 3;
  const picture = await Promise.all(
    tiles.slice(0, 9).map(async ({ file, color }, index) => ({
      input: await sharp({ create: { width: size, height: size, channels: 3, background: palette[color] } })
        .composite([{ input: await dish(file, size) }])
        .png()
        .toBuffer(),
      left: OG_SIZE.width - (3 - (index % 3)) * size,
      top: Math.floor(index / 3) * size,
    })),
  );
  return draw({ ...card, picture });
}

/** Nine ingredient stickers. */
export async function drawStickerCard(card: Omit<Card, 'picture'>, files: string[]): Promise<Buffer> {
  const size = 165;
  const picture = await Promise.all(
    files.slice(0, 9).map(async (file, index) => ({
      input: await sharp(file).resize(size, size).png().toBuffer(),
      left: 625 + (index % 3) * 185,
      top: 42 + Math.floor(index / 3) * 190,
    })),
  );
  return draw({ ...card, picture });
}
