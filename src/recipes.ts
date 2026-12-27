import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { langs } from './i18n';
import { sumNutrition } from './nutrition';

export type Recipe = CollectionEntry<'recipes'>;

const art = import.meta.glob<{ default: ImageMetadata }>('./ingredients/*.webp', { eager: true });

export function ingredientArt(name: string): ImageMetadata {
  const file = art[`./ingredients/${name}.webp`];
  if (!file) throw new Error(`No picture for ingredient "${name}". Run: pnpm ingredient:image ${name}`);
  return file.default;
}

export const totalMinutes = ({ data: { time } }: Recipe) => time.prep + (time.rest ?? 0) + (time.cook ?? 0);

const foods = new Map((await getCollection('ingredients')).map((food) => [food.id, food.data]));

export const recipeNutrition = ({ data }: Recipe) => sumNutrition(data.ingredients, data.servings, foods);

/** A recipe with everything that is needed to set the Ninja. */
export type FryerRecipe = Recipe & { data: { temp: number; ninja: NonNullable<Recipe['data']['ninja']> } };

export const isFryerRecipe = (recipe: Recipe): recipe is FryerRecipe =>
  recipe.data.method === 'airFryer' && recipe.data.temp !== undefined && recipe.data.ninja !== undefined;

const allRecipes = await getCollection('recipes');

/** Mains go with sides and the other way round. Snacks stay alone. */
export function pairingsFor({ data: { course } }: FryerRecipe): FryerRecipe[] {
  if (course === 'snack') return [];
  const wanted = course === 'main' ? 'side' : 'main';
  return allRecipes.filter(isFryerRecipe).filter((recipe) => recipe.data.course === wanted);
}

export async function recipePaths() {
  const recipes = await getCollection('recipes');
  return langs.flatMap((lang) => recipes.map((recipe) => ({ params: { lang, slug: recipe.id }, props: { lang, recipe } })));
}
