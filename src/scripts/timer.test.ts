import { describe, expect, it } from 'vitest';
import { addMinute, clock, isForgotten, isRinging, parseTimers, secondsLeft, toggle } from './timer';

const NOW = 1_000_000;
const FULL = 300;

describe('toggle', () => {
  it('starts, pauses, and resumes without losing time', () => {
    const started = toggle(undefined, FULL, NOW);
    expect(started).toEqual({ endsAt: NOW + 300_000 });
    const paused = toggle(started, FULL, NOW + 100_000);
    expect(paused).toEqual({ left: 200 });
    expect(toggle(paused, FULL, NOW + 500_000)).toEqual({ endsAt: NOW + 700_000 });
  });

  it('stops the alarm and goes back to the beginning', () => {
    expect(toggle({ endsAt: NOW }, FULL, NOW)).toBeUndefined();
  });
});

describe('addMinute', () => {
  it('extends a waiting, paused, running, and ringing timer', () => {
    expect(addMinute(undefined, FULL, NOW)).toEqual({ left: 360 });
    expect(addMinute({ left: 10 }, FULL, NOW)).toEqual({ left: 70 });
    expect(addMinute({ endsAt: NOW + 5000 }, FULL, NOW)).toEqual({ endsAt: NOW + 65_000 });
    expect(addMinute({ endsAt: NOW - 30_000 }, FULL, NOW)).toEqual({ endsAt: NOW + 60_000 });
  });
});

describe('alarm', () => {
  it('rings from zero on and never counts below it', () => {
    expect(isRinging({ endsAt: NOW + 1 }, NOW)).toBe(false);
    expect(isRinging({ endsAt: NOW }, NOW)).toBe(true);
    expect(isRinging({ left: 0 }, NOW)).toBe(false);
    expect(secondsLeft({ endsAt: NOW - 9000 }, NOW)).toBe(0);
  });

  it('is forgotten after an hour', () => {
    expect(isForgotten({ endsAt: NOW - 3_600_000 }, NOW)).toBe(false);
    expect(isForgotten({ endsAt: NOW - 3_600_001 }, NOW)).toBe(true);
  });
});

describe('parseTimers', () => {
  it('reads saved timers back', () => {
    const timers = new Map([
      [1, { left: 20 }],
      [3, { endsAt: NOW }],
    ]);
    expect(parseTimers(JSON.stringify([...timers]))).toEqual(timers);
  });

  it.each([null, '', 'broken', '{}', '[1]', '[["1",{"left":1}]]', '[[1,{"left":"x"}]]'])('ignores %j', (json) => {
    expect(parseTimers(json).size).toBe(0);
  });
});

it('shows long timers in minutes', () => {
  expect([clock(5), clock(65), clock(3600)]).toEqual(['00:05', '01:05', '60:00']);
});
