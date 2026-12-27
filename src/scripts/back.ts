const KEY = 'knusper:home';

/** Keeps the filters of the start page for the link back to it. */
export const rememberHome = (query: string) => {
  sessionStorage.setItem(KEY, query);
};

/** Leads back to the filtered list, and to the same place in it when the browser still knows it. */
export function setupBack(link: HTMLAnchorElement) {
  const home = link.pathname;
  link.search = sessionStorage.getItem(KEY) ?? '';
  link.addEventListener('click', (event) => {
    const newTab = event.metaKey || event.ctrlKey || event.shiftKey;
    const cameFromHome = document.referrer !== '' && new URL(document.referrer).pathname === home;
    if (newTab || !cameFromHome || history.length < 2) return;
    event.preventDefault();
    history.back();
  });
}
