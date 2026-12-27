import '@ui-sdk/web/button';
import { copyText } from './clipboard';

/** Opens the share menu of the phone. Browsers without one copy the link instead. */
export function setupShare(button: HTMLElement) {
  const link = `${location.origin}${location.pathname}`;
  const title = button.dataset['share'] ?? document.title;

  // Without clipboard access, show the link so that it can be copied by hand.
  const copy = () => copyText(link, button.dataset['copied'] ?? link, link);

  const share = async () => {
    if (!('share' in navigator)) {
      await copy();
      return;
    }
    try {
      await navigator.share({ title, url: link });
    } catch (error) {
      const closedByUser = error instanceof DOMException && error.name === 'AbortError';
      if (!closedByUser) await copy();
    }
  };

  button.addEventListener('action', () => void share());
}
