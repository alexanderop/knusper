/** Rules for the Ninja Double Stack XL, taken from its quick start guide. */

export type Drawers = 'one' | 'both' | 'batches';

/** Food should lie in one layer, so bigger amounts go into both drawers and then into batches. */
export function drawersFor(people: number, peoplePerDrawer: number): Drawers {
  if (people <= peoplePerDrawer) return 'one';
  return people <= peoplePerDrawer * 2 ? 'both' : 'batches';
}

export interface Settings {
  temp: number;
  /** Shortest and longest time. */
  minutes: readonly [number, number];
}

/** SYNC ends both zones together. The zone with the shorter time shows HOLD and starts this many minutes later. */
export const holdMinutes = (zone: Settings, other: Settings): number => Math.max(0, other.minutes[0] - zone.minutes[0]);

export const formatRange = ([from, to]: Settings['minutes']): string => (from === to ? `${from} min` : `${from}–${to} min`);
