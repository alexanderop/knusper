// Prints the structured recipe data that a recipe page publishes.
// Usage: pnpm recipe:read <url> [<url> ...]
import { messageOf } from './codex.ts';
import { extractRecipe } from './schema-org.ts';

async function read(url: string) {
  const response = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; recipe-reader)' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const recipe = extractRecipe(await response.text());
  if (!recipe) throw new Error('no schema.org recipe found on this page');
  return { url: response.url, ...recipe };
}

const urls = process.argv.slice(2);
if (urls.length === 0) {
  console.error('Usage: pnpm recipe:read <url> [<url> ...]');
  process.exitCode = 1;
}

const results = await Promise.allSettled(urls.map(read));
for (const [index, result] of results.entries()) {
  if (result.status === 'fulfilled') console.log(JSON.stringify(result.value, null, 2));
  else {
    process.exitCode = 1;
    console.error(`${urls[index] ?? ''}: ${messageOf(result.reason)}`);
  }
}
