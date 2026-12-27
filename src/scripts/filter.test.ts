import { describe, expect, it } from 'vitest';
import { matches, readFilters, writeFilters, type Entry, type Filters } from './filter';

const none: Filters = { text: '', diet: undefined, extras: [] };
const lasagne: Entry = { words: 'Zucchini-Lasagne Käse Reis', diet: 'vegetarian', course: 'main', minutes: 45 };

describe('filters in the address', () => {
  it('survive a round trip', () => {
    const filters: Filters = { text: 'feta & nuts', diet: 'vegan', extras: ['quick', 'side'] };
    expect(readFilters(writeFilters(filters))).toEqual(filters);
  });

  it('leave the address clean when nothing is chosen', () => {
    expect(writeFilters(none)).toBe('');
  });

  it('ignore values that do not exist', () => {
    expect(readFilters('?diet=stones&show=quick,dessert')).toEqual({ ...none, extras: ['quick'] });
  });
});

describe('matches', () => {
  it('finds words in any order, without accents or capitals', () => {
    expect(matches(lasagne, { ...none, text: 'kase zucchini' })).toBe(true);
    expect(matches(lasagne, { ...none, text: 'zucchini tofu' })).toBe(false);
  });

  it('does not find "Ei" inside "Reis"', () => {
    expect(matches(lasagne, { ...none, text: 'ei' })).toBe(false);
    expect(matches({ ...lasagne, words: 'Paprika Eier' }, { ...none, text: 'ei' })).toBe(true);
  });

  it('counts vegan dishes as vegetarian, but not the other way round', () => {
    expect(matches({ ...lasagne, diet: 'vegan' }, { ...none, diet: 'vegetarian' })).toBe(true);
    expect(matches(lasagne, { ...none, diet: 'vegan' })).toBe(false);
  });

  it('accepts any of the chosen courses, but only within the time', () => {
    expect(matches(lasagne, { ...none, extras: ['main', 'side'] })).toBe(true);
    expect(matches(lasagne, { ...none, extras: ['snack'] })).toBe(false);
    expect(matches(lasagne, { ...none, extras: ['quick', 'main'] })).toBe(false);
    expect(matches({ ...lasagne, minutes: 30 }, { ...none, extras: ['quick'] })).toBe(true);
  });
});
