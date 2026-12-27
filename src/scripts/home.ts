import '@ui-sdk/web/button';
import '@ui-sdk/web/input';
import '@ui-sdk/web/segmented-control';
import '@ui-sdk/web/toggle';
import { arrange } from '../arrange';
import { ui } from '../i18n';
import { rememberHome } from './back';
import { find, findAll } from './dom';
import { matches, readFilters, writeFilters, type Entry, type Filters } from './filter';
import { pageLang } from './lang';
import { setupSurprise } from './surprise';

const entryOf = ({ dataset }: HTMLElement): Entry => ({
  words: dataset['words'] ?? '',
  diet: dataset['diet'] ?? '',
  course: dataset['course'] ?? '',
  minutes: Number(dataset['minutes']),
});

const columnsOf = (list: HTMLElement) => getComputedStyle(list).gridTemplateColumns.split(' ').length;

let current: ViewTransition | undefined;

/** Lets the tiles glide to their new places. Without support, or for people who want less motion, they just move. */
function glide(list: HTMLElement, move: () => void) {
  if (!('startViewTransition' in document) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    move();
    return;
  }
  // The names are only there while gliding, because the change to a recipe page has its own animation.
  list.classList.add('is-gliding');
  const transition = document.startViewTransition(move);
  const stop = () => {
    if (current === transition) list.classList.remove('is-gliding');
  };
  current = transition;
  transition.finished.then(stop, stop);
}
export function setupHome() {
  const t = ui[pageLang()];
  const search = document.querySelector('ui-input');
  const diet = document.querySelector('ui-segmented-control');
  const extras = document.querySelector('ui-toggle-group');
  if (!search || !diet || !extras) throw new Error('The filters are missing on this page');
  const list = find(document, '.recipes');
  const recipes = findAll(document, '[data-words]').map((element) => ({ element, entry: entryOf(element) }));
  const count = find(document, '[data-count]');
  const empty = find(document, '[data-empty]');
  const resets = findAll(document, '[data-reset]');
  const quickReset = find(document, '.found [data-reset]');

  let columns = 0;

  const show = (filters: Filters) => {
    const visible: HTMLElement[] = [];
    for (const { element, entry } of recipes) {
      const fits = matches(entry, filters);
      element.hidden = !fits;
      if (fits) visible.push(element);
    }
    columns = columnsOf(list);
    list.append(...arrange(visible, ({ dataset }) => dataset['color'] ?? '', [columns]));
    const found = visible.length;
    count.textContent = `${found} ${found === 1 ? t.recipe : t.recipes}`;
    empty.hidden = found > 0;
    const query = writeFilters(filters);
    // Without a result, the big button below does the same.
    quickReset.hidden = query === '' || found === 0;
    history.replaceState(history.state, '', `${location.pathname}${query}`);
    rememberHome(query);
  };

  let filters = readFilters(location.search);
  const change = (changed: Partial<Filters>) => {
    filters = { ...filters, ...changed };
    glide(list, () => {
      show(filters);
    });
  };
  const fillControls = () => {
    search.value = filters.text;
    diet.value = filters.diet ?? 'all';
    extras.value = filters.extras;
  };

  search.addEventListener('valuechange', ({ detail }) => {
    // Gliding after every letter would be restless.
    filters = { ...filters, text: detail.value };
    show(filters);
  });
  diet.addEventListener('valuechange', ({ detail }) => {
    change({ diet: readFilters(`?diet=${detail.value ?? ''}`).diet });
  });
  extras.addEventListener('valuechange', ({ detail }) => {
    change({ extras: readFilters(`?show=${detail.value.join(',')}`).extras });
  });
  for (const reset of resets) {
    reset.addEventListener('action', () => {
      change(readFilters(''));
      fillControls();
      // The pressed button disappears, so the focus needs a new place.
      find(diet, '[value="all"]').focus();
    });
  }

  window.addEventListener('resize', () => {
    if (columnsOf(list) !== columns) show(filters);
  });
  setupSurprise(find(document, '.surprise'));

  fillControls();
  show(filters);
}
