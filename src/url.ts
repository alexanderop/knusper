/** Every link inside the site goes through here, because the site lives in a subfolder on GitHub Pages. */
export const url = (path: string): string => `${import.meta.env.BASE_URL}${path}`;
