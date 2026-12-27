const TOAST_MS = 3000;

/** Opens the share menu of the phone. Browsers without one copy the link instead. */
export function setupShare(button: HTMLButtonElement, status: HTMLElement) {
  const link = `${location.origin}${location.pathname}`;
  const title = button.dataset['share'] ?? document.title;
  let hide: ReturnType<typeof setTimeout> | undefined;

  const announce = (message: string) => {
    clearTimeout(hide);
    status.textContent = message;
    hide = setTimeout(() => {
      status.textContent = '';
    }, TOAST_MS);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      announce(button.dataset['copied'] ?? link);
    } catch {
      // Without clipboard access, show the link so that it can be copied by hand.
      announce(link);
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
