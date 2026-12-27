import { courses, diets, type Course, type Diet } from '../i18n';

const QUICK_MINUTES = 30;

/** "quick" limits the time, the others are courses. */
export const extras = ['quick', ...courses] as const;
type Extra = (typeof extras)[number];

export interface Filters {
  text: string;
  /** Nothing chosen means every diet. */
  diet: Diet | undefined;
  extras: Extra[];
}

export interface Entry {
  /** Title and ingredients. */
  words: string;
  diet: string;
  course: string;
  minutes: number;
}

/** The filters live in the address, so going back, reloading, and sharing a link keep them. */
export function readFilters(query: string): Filters {
  const parameters = new URLSearchParams(query);
  const chosen = parameters.get('show')?.split(',') ?? [];
  return {
    text: parameters.get('q') ?? '',
    diet: diets.find((diet) => diet === parameters.get('diet')),
    extras: extras.filter((extra) => chosen.includes(extra)),
  };
}

export function writeFilters({ text, diet, extras: chosen }: Filters): string {
  const parameters = new URLSearchParams();
  if (text.trim() !== '') parameters.set('q', text.trim());
  if (diet) parameters.set('diet', diet);
  if (chosen.length > 0) parameters.set('show', chosen.join(','));
  const query = parameters.toString();
  return query && `?${query}`;
}

/** "Käse" and "kase" are the same word for a search. */
const simplify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/\p{Mark}/gu, '');

/** Short words only count at the start of a word. Otherwise "Ei" would also find "Reis". */
function hasWord(words: string, wanted: string): boolean {
  if (wanted.length > 2) return words.includes(wanted);
  return words.split(/[^\p{Letter}\p{Number}]+/u).some((word) => word.startsWith(wanted));
}

function fitsDiet(diet: string, wanted: Diet | undefined): boolean {
  return wanted === undefined || diet === wanted || (wanted === 'vegetarian' && diet === 'vegan');
}

export function matches(entry: Entry, { text, diet, extras: chosen }: Filters): boolean {
  if (!fitsDiet(entry.diet, diet)) return false;
  if (chosen.includes('quick') && entry.minutes > QUICK_MINUTES) return false;
  const wantedCourses: string[] = chosen.filter((extra): extra is Course => extra !== 'quick');
  if (wantedCourses.length > 0 && !wantedCourses.includes(entry.course)) return false;
  const words = simplify(entry.words);
  return simplify(text)
    .split(/\s+/u)
    .filter(Boolean)
    .every((wanted) => hasWord(words, wanted));
}
