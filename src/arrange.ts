/** The start page has this color. Tiles with it would melt into the header. */
const PAGE_COLOR = 'butter';

/** Stops a hopeless search early. */
const MAX_TRIES = 20_000;

type Allowed = (color: string, position: number, placed: readonly string[]) => boolean;

/** In a grid, a tile touches the one before it in the row and the one above it. */
const differsFromNeighbours =
  (columns: readonly number[]): Allowed =>
  (color, position, placed) =>
    columns.every(
      (count) => (position % count === 0 || placed[position - 1] !== color) && (position < count || placed[position - count] !== color),
    );

const differsFromPage =
  (columns: readonly number[]): Allowed =>
  (color, position) =>
    color !== PAGE_COLOR || columns.every((count) => position >= count);

/** Finds an order in which every tile is allowed. Keeps the given order where it can. */
function search(colors: readonly string[], allowed: Allowed): number[] | undefined {
  const order: number[] = [];
  const placed: string[] = [];
  const left = new Set(colors.keys());
  let tries = 0;
  const fill = (): boolean => {
    if (left.size === 0) return true;
    tries += 1;
    if (tries > MAX_TRIES) return false;
    const seen = new Set<string>();
    for (const index of [...left].toSorted((a, b) => a - b)) {
      const color = colors[index] ?? '';
      // Two tiles with the same color lead to the same result.
      if (seen.has(color) || !allowed(color, order.length, placed)) continue;
      seen.add(color);
      left.delete(index);
      order.push(index);
      placed.push(color);
      if (fill()) return true;
      left.add(index);
      order.pop();
      placed.pop();
    }
    return false;
  };
  return fill() ? order : undefined;
}

/**
 * Orders tiles so that no two with the same color touch and none touches the header with its own color.
 * With several column counts the order fits all of them. When it is impossible, only the first rule counts,
 * and when that is impossible too, the order stays.
 */
export function arrange<T>(items: readonly T[], colorOf: (item: T) => string, columns: readonly number[]): T[] {
  const colors = items.map(colorOf);
  const apart = differsFromNeighbours(columns);
  const offPage = differsFromPage(columns);
  const order = search(colors, (...tile) => apart(...tile) && offPage(...tile)) ?? search(colors, apart) ?? [...items.keys()];
  return order.flatMap((index) => items.slice(index, index + 1));
}
