import { z } from 'astro/zod';
import { fitsCalories, type Nutrition } from '../src/nutrition.ts';

export interface Product {
  code: string;
  name: string;
  nutrition: Nutrition;
  hasFiber: boolean;
}

const text = z.union([z.string(), z.array(z.string()).transform((names) => names[0] ?? '')]);

const hit = z.object({
  code: z.string(),
  product_name: text.nullish(),
  nutriments: z.object({
    'energy-kcal_100g': z.number().positive(),
    proteins_100g: z.number(),
    carbohydrates_100g: z.number(),
    fat_100g: z.number(),
    fiber_100g: z.number().nullish(),
  }),
});

const answer = z.object({ hits: z.array(z.unknown()) });

const round = (value: number) => Math.round(value * 10) / 10;

/** Returns undefined for products with missing or contradictory values. */
export function toProduct(raw: unknown): Product | undefined {
  const { success, data } = hit.safeParse(raw);
  if (!success) return undefined;
  const { nutriments } = data;
  const nutrition = {
    kcal: round(nutriments['energy-kcal_100g']),
    protein: round(nutriments.proteins_100g),
    carbs: round(nutriments.carbohydrates_100g),
    fat: round(nutriments.fat_100g),
    fiber: round(nutriments.fiber_100g ?? 0),
  };
  if (!fitsCalories(nutrition)) return undefined;
  return { code: data.code, name: data.product_name ?? '?', nutrition, hasFiber: typeof nutriments.fiber_100g === 'number' };
}

/** Puts the most typical product first: closest to the median calories, preferably with a fibre value. */
export function rankProducts(products: Product[]): Product[] {
  const calories = products.map((product) => product.nutrition.kcal).toSorted((a, b) => a - b);
  const median = calories[Math.floor(calories.length / 2)] ?? 0;
  const distance = ({ nutrition, hasFiber }: Product) => Math.abs(nutrition.kcal - median) + (hasFiber ? 0 : median * 0.1 + 1);
  return products.toSorted((a, b) => distance(a) - distance(b));
}

export async function searchProducts(query: string): Promise<Product[]> {
  const url = new URL('https://search.openfoodfacts.org/search');
  url.search = new URLSearchParams({ q: query, fields: 'code,product_name,nutriments', page_size: '100' }).toString();
  const response = await fetch(url, { headers: { 'user-agent': 'recipe-nutrition-script/1.0' }, signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`Open Food Facts answered with HTTP ${response.status}`);
  const { hits } = answer.parse(await response.json());
  return hits.map(toProduct).filter((product) => product !== undefined);
}
