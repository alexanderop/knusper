import '@ui-sdk/web/button';
import '@ui-sdk/web/checkbox';
import '@ui-sdk/web/meter';
import { ui } from '../i18n';
import { copyText } from './clipboard';
import { find, findAll } from './dom';
import { pageLang } from './lang';

const KEY = 'knusper:pantry';

/** Keeps what someone has at home on this device and copies the rest as a shopping list. */
export function setupPantry(root: HTMLElement) {
  const t = ui[pageLang()];
  const group = root.querySelector('ui-checkbox-group');
  const meter = root.querySelector('ui-meter');
  const copy = root.querySelector('ui-button');
  if (!group || !meter || !copy) throw new Error('The pantry list is missing on this page');
  const names = new Map(findAll(root, '[data-basic]').map((element) => [element.dataset['basic'] ?? '', element.textContent.trim()]));
  const count = find(root, '[data-at-home]');

  let atHome = new Set((localStorage.getItem(KEY) ?? '').split(',').filter((id) => names.has(id)));

  const render = () => {
    meter.value = atHome.size;
    const complete = atHome.size === names.size;
    count.textContent = complete ? t.pantryComplete : `${atHome.size} ${t.of} ${names.size} ${t.atHome}`;
    copy.disabled = complete;
  };

  group.addEventListener('valuechange', ({ detail }) => {
    atHome = new Set(detail.value);
    localStorage.setItem(KEY, [...atHome].join(','));
    render();
  });
  copy.addEventListener('action', () => {
    const missing = [...names].filter(([id]) => !atHome.has(id)).map(([, name]) => name);
    void copyText(missing.join('\n'), t.missingCopied, t.copyFailed);
  });

  group.value = [...atHome];
  render();
}
