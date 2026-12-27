/** Finds an element that must exist. A missing one is a bug in the page, so it fails with a clear message. */
export function find(root: ParentNode, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`"${selector}" is missing on this page`);
  return element;
}

export const findAll = (root: ParentNode, selector: string): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(selector)];

export function findButton(root: ParentNode, selector: string): HTMLButtonElement {
  const element = find(root, selector);
  if (!(element instanceof HTMLButtonElement)) throw new TypeError(`"${selector}" is not a button`);
  return element;
}
