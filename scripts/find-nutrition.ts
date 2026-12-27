// Looks up an ingredient in Open Food Facts once and saves its values per 100 g in src/ingredients/<name>.yaml.
// Products whose calories do not fit their protein, carbs, and fat are ignored. The most typical one of the rest is saved.
// Usage: pnpm ingredient:nutrition <name> [<name> ...]   or   --missing for all without values
//        pnpm ingredient:nutrition <name> --product <barcode>   to choose one of the listed products yourself
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { messageOf } from './codex.ts';
import { rankProducts, searchProducts, type Product } from './open-food-facts.ts';

const DIR = 'src/ingredients';
const PAUSE_MS = 6500; // Open Food Facts allows 10 searches per minute.
const SHOWN_ALTERNATIVES = 8;

const read = (name: string) => readFile(`${DIR}/${name}.yaml`, 'utf8');

async function withoutNutrition(): Promise<string[]> {
  const names = (await readdir(DIR)).filter((file) => file.endsWith('.yaml')).map((file) => file.replace('.yaml', ''));
  const texts = await Promise.all(names.map(read));
  return names.filter((_, index) => !/^nutrition:/mu.test(texts[index] ?? ''));
}

const describe = ({ code, name, nutrition: { kcal, protein, carbs, fat, fiber } }: Product) =>
  `${code}  ${kcal} kcal, P ${protein}, C ${carbs}, F ${fat}, fibre ${fiber}  ${name}`;

async function lookUp(name: string, barcode: string | undefined): Promise<void> {
  const yaml = await read(name);
  const query = /^search: (.+)$/mu.exec(yaml)?.[1];
  if (query === undefined) throw new Error('add a "search" line first');
  const ranked = rankProducts(await searchProducts(query));
  const chosen = barcode === undefined ? ranked[0] : ranked.find((product) => product.code === barcode);
  if (!chosen)
    throw new Error(barcode === undefined ? 'no usable product found, try other search words' : `product ${barcode} is not in the results`);

  const values = Object.entries(chosen.nutrition).map(([key, value]) => `${key}: ${value}`);
  const line = `nutrition: { product: "${chosen.code}", ${values.join(', ')} }`;
  await writeFile(`${DIR}/${name}.yaml`, `${yaml.replace(/^nutrition: .*\n?/mu, '').trimEnd()}\n${line}\n`);

  console.log(`✓ ${name} (${ranked.length} usable)\n    ${describe(chosen)}`);
  const others = ranked.filter((product) => product !== chosen).slice(0, SHOWN_ALTERNATIVES);
  for (const other of others) console.log(`      or ${describe(other)}`);
}

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { missing: { type: 'boolean', default: false }, product: { type: 'string' } },
});
const names = options.missing ? await withoutNutrition() : positionals;
if (names.length === 0 && options.missing) console.log('Nothing to look up.');
else if (names.length === 0 || (options.product !== undefined && names.length !== 1)) {
  console.error('Usage: pnpm ingredient:nutrition <name> [--product <barcode>] or --missing');
  process.exitCode = 1;
}

for (const [index, name] of names.entries()) {
  try {
    // oxlint-disable no-await-in-loop -- one request at a time keeps the rate limit
    if (index > 0) await wait(PAUSE_MS);
    await lookUp(name, options.product);
    // oxlint-enable no-await-in-loop
  } catch (error) {
    process.exitCode = 1;
    console.error(`✗ ${name}: ${messageOf(error)}`);
  }
}
