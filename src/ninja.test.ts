import { describe, expect, it } from 'vitest';
import { drawersFor, formatRange, holdMinutes } from './ninja';

it('uses the second drawer before cooking in batches', () => {
  expect([1, 3, 4, 6, 7].map((people) => drawersFor(people, 3))).toEqual(['one', 'one', 'both', 'both', 'batches']);
});

describe('holdMinutes', () => {
  const salmon = { temp: 200, minutes: [10, 12] } as const;
  const sprouts = { temp: 200, minutes: [15, 20] } as const;

  it('lets only the shorter zone wait', () => {
    expect(holdMinutes(salmon, sprouts)).toBe(5);
    expect(holdMinutes(sprouts, salmon)).toBe(0);
  });
});

it('writes a range only when there is one', () => {
  expect([formatRange([12, 15]), formatRange([12, 12])]).toEqual(['12–15 min', '12 min']);
});
