import { describe, expect, it } from 'vitest';
import { arrange } from './arrange';

const sort = (colors: string[], ...columns: number[]) => arrange(colors, (color) => color, columns);

const touching = (colors: string[], columns: number) =>
  colors.filter(
    (color, index) => (index % columns > 0 && colors[index - 1] === color) || (index >= columns && colors[index - columns] === color),
  );

describe('arrange', () => {
  it('keeps an order that already works', () => {
    expect(sort(['mint', 'pink', 'lime', 'sky'], 2)).toEqual(['mint', 'pink', 'lime', 'sky']);
  });

  it('separates equal colors in every column count', () => {
    const colors = ['mint', 'mint', 'sky', 'sky', 'lime', 'pink', 'tomato', 'lilac', 'orange'];
    const sorted = sort(colors, 2, 3, 4);
    expect([2, 3, 4].flatMap((columns) => touching(sorted, columns))).toEqual([]);
    expect(sorted.toSorted()).toEqual(colors.toSorted());
  });

  it('keeps the color of the page out of the first row', () => {
    expect(sort(['butter', 'mint', 'sky', 'pink'], 2).slice(0, 2)).not.toContain('butter');
  });

  it('never loses a tile when it is impossible', () => {
    expect(sort(['butter'], 2)).toEqual(['butter']);
    expect(sort(['mint', 'mint', 'mint'], 2)).toEqual(['mint', 'mint', 'mint']);
  });
});
