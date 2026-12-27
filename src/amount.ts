import type { Lang } from './i18n';

/** Everyone starts with a meal for two. */
export const DEFAULT_PEOPLE = 2;
export const MAX_PEOPLE = 24;

export const units = ['g', 'ml', 'tsp', 'tbsp', 'piece', 'clove', 'can', 'bunch', 'pinch'] as const;
export type Unit = (typeof units)[number];

export const isUnit = (value: string): value is Unit => (units as readonly string[]).includes(value);

/** [one, many] per language. */
const labels: Record<Unit, Record<Lang, [string, string]>> = {
  g: { en: ['g', 'g'], de: ['g', 'g'] },
  ml: { en: ['ml', 'ml'], de: ['ml', 'ml'] },
  tsp: { en: ['tsp', 'tsp'], de: ['TL', 'TL'] },
  tbsp: { en: ['tbsp', 'tbsp'], de: ['EL', 'EL'] },
  piece: { en: ['', ''], de: ['', ''] },
  clove: { en: ['clove', 'cloves'], de: ['Zehe', 'Zehen'] },
  can: { en: ['can', 'cans'], de: ['Dose', 'Dosen'] },
  bunch: { en: ['bunch', 'bunches'], de: ['Bund', 'Bund'] },
  pinch: { en: ['pinch', 'pinches'], de: ['Prise', 'Prisen'] },
};

const quarters = ['', '¼', '½', '¾'] as const;

function asFraction(amount: number): string {
  if (amount < 0.2) return '⅛';
  const rounded = Math.round(amount * 4) / 4;
  const whole = Math.floor(rounded);
  return `${whole || ''}${quarters[(rounded - whole) * 4] ?? ''}`;
}

function asWeight(amount: number): number {
  const precision = amount >= 100 ? 5 : amount >= 10 ? 1 : 0.5;
  return Math.max(precision, Math.round(amount / precision) * precision);
}

export function formatAmount(amount: number, unit: Unit, lang: Lang): string {
  // A quarter tablespoon is hard to measure, a teaspoon is not.
  if (unit === 'tbsp' && amount < 0.5) return formatAmount(amount * 3, 'tsp', lang);
  if (unit === 'ml' && amount >= 1000) return `${new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(amount / 1000)} l`;
  const number =
    unit === 'g' || unit === 'ml' ? new Intl.NumberFormat(lang, { useGrouping: false }).format(asWeight(amount)) : asFraction(amount);
  return `${number} ${labels[unit][lang][amount > 1 ? 1 : 0]}`.trim();
}

export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return [hours && `${hours} h`, minutes && `${minutes} min`].filter(Boolean).join(' ');
}
