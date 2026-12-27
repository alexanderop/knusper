import sharp, { type Sharp } from 'sharp';

/** Image models miss the exact backdrop colour by a little. This shifts the picture so it matches the page. */
export async function matchBackdrop(input: string, hex: string): Promise<Sharp> {
  const image = sharp(input).removeAlpha().resize(1000, 1000);
  const strip = await image.clone().extract({ left: 0, top: 0, width: 1000, height: 30 }).png().toBuffer();
  const { channels } = await sharp(strip).stats();
  const factors = channels.map(({ mean }, channel) => Number.parseInt(hex.slice(1 + channel * 2, 3 + channel * 2), 16) / mean);
  if (factors.some((factor) => factor < 0.8 || factor > 1.25)) throw new Error('the backdrop has the wrong colour, draw it again');
  return image.linear(factors, [0, 0, 0]);
}
