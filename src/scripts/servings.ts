import { DEFAULT_PEOPLE, formatAmount, isUnit, MAX_PEOPLE } from '../amount';
import { ui } from '../i18n';
import { findAll } from './dom';
import { pageLang } from './lang';

function readPeople(key: string): number {
  const saved = Number(localStorage.getItem(key));
  return Number.isInteger(saved) && saved >= 1 && saved <= MAX_PEOPLE ? saved : DEFAULT_PEOPLE;
}

/** Keeps every amount and calorie number on the page in step with the number of people. */
export function setupServings(root: HTMLElement) {
  const key = `knusper:servings:${root.dataset['slug'] ?? ''}`;
  const recipeServings = Number(root.dataset['servings']);
  const lang = pageLang();
  const t = ui[lang];
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-people-change]')];
  let people = readPeople(key);

  const render = () => {
    for (const element of findAll(root, '[data-amount]')) {
      const { amount, unit = '' } = element.dataset;
      if (isUnit(unit)) element.textContent = formatAmount(Number(amount) * people, unit, lang);
    }
    for (const element of findAll(root, '[data-per-person]')) {
      element.textContent = String(Math.round(Number(element.dataset['perPerson']) * people));
    }
    for (const element of findAll(root, '[data-people]')) element.textContent = `${people} ${people === 1 ? t.person : t.people}`;
    for (const button of buttons) {
      const next = people + Number(button.dataset['peopleChange']);
      button.disabled = next < 1 || next > MAX_PEOPLE;
    }
    for (const hint of findAll(root, '[data-batches]')) hint.hidden = people <= recipeServings;
  };

  const change = (difference: number) => {
    people += difference;
    localStorage.setItem(key, String(people));
    render();
  };
  for (const button of buttons) {
    button.addEventListener('click', () => {
      change(Number(button.dataset['peopleChange']));
    });
  }
  render();
}
