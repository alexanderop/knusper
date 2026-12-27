import '@ui-sdk/web/number-input';
import { DEFAULT_PEOPLE, formatAmount, isUnit, MAX_PEOPLE } from '../amount';
import { ui } from '../i18n';
import { drawersFor } from '../ninja';
import { findAll } from './dom';
import { pageLang } from './lang';

function readPeople(key: string): number {
  const saved = Number(localStorage.getItem(key));
  return Number.isInteger(saved) && saved >= 1 && saved <= MAX_PEOPLE ? saved : DEFAULT_PEOPLE;
}

/** Keeps every amount and calorie number on the page in step with the number of people. */
export function setupServings(root: HTMLElement) {
  const key = `knusper:servings:${root.dataset['slug'] ?? ''}`;
  const lang = pageLang();
  const t = ui[lang];
  const input = root.querySelector('ui-number-input');
  let people = readPeople(key);

  const render = () => {
    for (const element of findAll(root, '[data-amount]')) {
      const { amount, unit = '' } = element.dataset;
      if (isUnit(unit)) element.textContent = formatAmount(Number(amount) * people, unit, lang);
    }
    for (const element of findAll(root, '[data-per-person]')) {
      element.textContent = String(Math.round(Number(element.dataset['perPerson']) * people));
    }
    for (const element of findAll(root, '[data-people-label]')) element.textContent = people === 1 ? t.person : t.people;
    for (const element of findAll(root, '[data-per-drawer]')) {
      const wanted = drawersFor(people, Number(element.dataset['perDrawer']));
      for (const option of findAll(element, '[data-drawers]')) option.hidden = option.dataset['drawers'] !== wanted;
    }
  };

  if (input) {
    input.value = people;
    input.addEventListener('valuechange', ({ detail }) => {
      // The field is empty for a moment while someone types a new number.
      if (detail.value === null) return;
      people = detail.value;
      localStorage.setItem(key, String(people));
      render();
    });
  }
  render();
}
