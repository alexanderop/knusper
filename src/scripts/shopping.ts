import '@ui-sdk/web/button';
import { ui } from '../i18n';
import { copyText } from './clipboard';
import { find, findAll } from './dom';
import { pageLang } from './lang';

/** One ingredient per line, for the number of people on the page. Rough amounts such as "to taste" do not help in a shop. */
function shoppingList(root: HTMLElement): string {
  const lines = findAll(root, '.ingredients .ingredient-text').map((item) =>
    [...item.querySelectorAll(':scope > :not(.rough)')].map((part) => part.textContent.trim()).join(' '),
  );
  return [find(root, 'h1').textContent.trim(), ...lines].join('\n');
}

export function setupShopping(root: HTMLElement) {
  const t = ui[pageLang()];
  find(root, '[data-copy-ingredients]').addEventListener('action', () => {
    void copyText(shoppingList(root), t.ingredientsCopied, t.copyFailed);
  });
}
