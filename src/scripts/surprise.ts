const ROLL_MS = 550;

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/** Rolls the dice and opens one of the recipes that are visible right now. */
export function setupSurprise(root: HTMLElement) {
  const rollThenOpen = async () => {
    const links = [...document.querySelectorAll<HTMLAnchorElement>('.recipes li:not([hidden]) a')];
    const link = links[Math.floor(Math.random() * links.length)];
    if (!link) return;
    root.classList.add('is-rolling');
    await wait(ROLL_MS);
    // Whoever comes back finds the dice at rest.
    root.classList.remove('is-rolling');
    link.click();
  };
  root.querySelector('ui-button')?.addEventListener('action', ({ detail }) => {
    detail.waitUntil(rollThenOpen());
  });
}
