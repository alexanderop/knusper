// One backdrop colour per recipe. Used by the site and by the image generator.
// All of them are light enough for the dark ink text.
export const palette = {
  sky: '#9CD3F0',
  mint: '#9FE0BE',
  lilac: '#C9B8F5',
  pink: '#FFB3C4',
  tomato: '#FF7F62',
  orange: '#FFA557',
  lime: '#C6E05A',
  butter: '#FFD65C',
} as const;

export type Color = keyof typeof palette;

export const isColor = (name: string): name is Color => Object.hasOwn(palette, name);

export const colors = Object.keys(palette).filter(isColor);
