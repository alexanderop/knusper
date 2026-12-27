import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import ts from 'typescript';

async function listFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return (
    entries
      // The JPEGs are only for link previews in other apps.
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.') && !entry.name.endsWith('.jpg'))
      .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)))
      .toSorted()
  );
}

/** Browsers run plain JavaScript, so the types have to go. */
const toBrowserScript = (source: string) =>
  ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;

/** After each build, writes sw.js with the list of every built file, so the whole cookbook works offline. */
export function offline(): AstroIntegration {
  let base = '/';
  return {
    name: 'offline',
    hooks: {
      'astro:config:done': ({ config }) => {
        ({ base } = config);
      },
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = await listFiles(root);
        const contents = await Promise.all(files.map((file) => readFile(path.join(root, file))));
        const hash = createHash('sha256');
        for (const [index, content] of contents.entries()) hash.update(files[index] ?? '').update(content);

        const urls = files.map((file) => `${base}${file.replace(/(^|\/)index\.html$/u, '$1')}`);
        const source = await readFile(new URL('sw/sw.ts', import.meta.url), 'utf8');
        const worker = toBrowserScript(source)
          .replace('BUILD_VERSION', JSON.stringify(hash.digest('hex').slice(0, 12)))
          .replace('BUILD_FILES', JSON.stringify(urls));
        await writeFile(path.join(root, 'sw.js'), worker);
        logger.info(`${urls.length} files available offline`);
      },
    },
  };
}
