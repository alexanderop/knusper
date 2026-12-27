import { existsSync } from 'node:fs';
import { glob, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

/** Fails the build when a page links to something on this site that does not exist, or has no preview picture. */
export function checkLinks(): AstroIntegration {
  let base = '/';
  let site = '';
  return {
    name: 'check-links',
    hooks: {
      'astro:config:done': ({ config }) => {
        ({ base, site = '' } = config);
      },
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const pages = await Array.fromAsync(glob('**/*.html', { cwd: root }));
        const exists = (link: string) => {
          if (!link.startsWith(base)) return false;
          const file = link.slice(base.length).replace(/[?#].*$/u, '');
          return existsSync(path.join(root, file === '' || file.endsWith('/') ? `${file}index.html` : file));
        };
        const broken = await Promise.all(
          pages.map(async (page) => {
            const html = await readFile(path.join(root, page), 'utf8');
            const links = [...html.matchAll(/\s(?:href|src)="(\/[^"]*)"/gu)].map(([, link = '']) => link);
            const previews = [...html.matchAll(/property="og:image" content="([^"]*)"/gu)].map(([, picture = '']) =>
              picture.replace(site, ''),
            );
            if (previews.length === 0) return [`${page} has no preview picture`];
            return [...links, ...previews].filter((link) => !exists(link)).map((link) => `${page} → ${link}`);
          }),
        );
        const messages = broken.flat();
        if (messages.length > 0) throw new Error(`Broken links:\n${messages.join('\n')}`);
        logger.info(`all links on ${pages.length} pages work`);
      },
    },
  };
}
