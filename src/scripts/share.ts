import { toast } from '@ui-sdk/web/toast';

/** Opens the share menu of the phone. Browsers without one copy the link instead. */
export function setupShare(button: HTMLButtonElement) {
  const link = `${location.origin}${location.pathname}`;
  const title = button.dataset['share'] ?? document.title;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast(button.dataset['copied'] ?? link);
    } catch {
      // Without clipboard access, show the link so that it can be copied by hand.
      toast(link);
    }
  };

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

  button.addEventListener('click', () => void share());
}
