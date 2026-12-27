import { describe, expect, it } from 'vitest';
import { formatAmount, formatMinutes } from './amount';

describe('formatAmount', () => {
  it.each([
    [1.25, 'tsp', 'en', '1¼ tsp'],
    [0.5, 'tsp', 'de', '½ TL'],
    [0.05, 'tsp', 'de', '⅛ TL'],
    [2, 'piece', 'en', '2'],
    [1, 'clove', 'de', '1 Zehe'],
    [1.5, 'clove', 'de', '1½ Zehen'],
    [2, 'can', 'en', '2 cans'],
  ] as const)('writes %s %s in %s as "%s"', (amount, unit, lang, expected) => {
    expect(formatAmount(amount, unit, lang)).toBe(expected);
  });

  it('rounds weights to what a kitchen scale can show', () => {
    expect(formatAmount(212.5, 'g', 'en')).toBe('215 g');
    expect(formatAmount(57.5, 'g', 'en')).toBe('58 g');
    expect(formatAmount(0.1, 'g', 'en')).toBe('0.5 g');
  });

  it('switches to litres and uses the decimal comma in German', () => {
    expect(formatAmount(1400, 'ml', 'en')).toBe('1.4 l');
    expect(formatAmount(1400, 'ml', 'de')).toBe('1,4 l');
  });

  it('writes small tablespoon amounts as teaspoons', () => {
    expect(formatAmount(1 / 6, 'tbsp', 'de')).toBe('½ TL');
    expect(formatAmount(0.5, 'tbsp', 'de')).toBe('½ EL');
  });
});

describe('formatMinutes', () => {
  it('leaves out empty hours and minutes', () => {
    expect([formatMinutes(35), formatMinutes(60), formatMinutes(75)]).toEqual(['35 min', '1 h', '1 h 15 min']);
  });
});
