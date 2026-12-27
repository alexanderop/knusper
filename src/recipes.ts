import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { langs } from './i18n';
import { isLowInProtein, sumNutrition } from './nutrition';
import { averageToBuy, basicsOf } from './pantry';

export type Recipe = CollectionEntry<'recipes'>;

const art = import.meta.glob<{ default: ImageMetadata }>('./ingredients/*.webp', { eager: true });

export function ingredientArt(name: string): ImageMetadata {
  const file = art[`./ingredients/${name}.webp`];
  if (!file) throw new Error(`No picture for ingredient "${name}". Run: pnpm ingredient:image ${name}`);
  return file.default;
}

export const totalMinutes = ({ data: { time } }: Recipe) => time.prep + (time.rest ?? 0) + (time.cook ?? 0);

/** The ingredients that a step needs. */
export const ingredientsOf = ({ data }: Recipe, step: Recipe['data']['steps'][number]) =>
  data.ingredients.filter((item) => step.uses.includes(item.id));

const foods = new Map((await getCollection('ingredients')).map((food) => [food.id, food.data]));

export const recipeNutrition = ({ data }: Recipe) => sumNutrition(data.ingredients, data.servings, foods);

/** The ideas for more protein, with what each one adds for one person. */
export function proteinIdeas(recipe: Recipe) {
  const { id, data } = recipe;
  const ideas = (data.protein ?? []).map((idea) => {
    const { item, amount, unit } = idea;
    return { idea, adds: sumNutrition([{ id: item.id, item, amount, unit }], 1, foods).perPerson };
  });
  if (ideas.length === 0 && isLowInProtein(recipeNutrition(recipe).perPerson)) {
    throw new Error(`src/recipes/${id}.yaml has little protein. Add ideas for more under "protein"`);
  }
  return ideas;
}

/** A recipe with everything that is needed to set the Ninja. */
export type FryerRecipe = Recipe & { data: { temp: number; ninja: NonNullable<Recipe['data']['ninja']> } };

export const isFryerRecipe = (recipe: Recipe): recipe is FryerRecipe =>
  recipe.data.method === 'airFryer' && recipe.data.temp !== undefined && recipe.data.ninja !== undefined;

const allRecipes = await getCollection('recipes');

// Water comes out of the tap.
const shoppingLists = allRecipes.map(({ data }) => data.ingredients.map(({ item }) => item.id).filter((id) => id !== 'water'));
const lasting = new Set([...foods].flatMap(([id, { pantry }]) => (pantry ? [id] : [])));

/** What to always have at home, most used first. */
export const basics = basicsOf(shoppingLists, lasting);
/** What is left to buy for a recipe on average when all of that is there. */
export const toBuy = averageToBuy(shoppingLists, new Set(basics.map(({ id }) => id)));

const MAX_PAIRINGS = 4;

/** SYNC runs each zone at one temperature, so a recipe that changes it midway has to cook alone. */
const keepsTemperature = ({ data }: FryerRecipe) => data.steps.every(({ temp }) => temp === undefined || temp === data.temp);

/** Mains go with sides and the other way round, closest cooking times first. Snacks stay alone. */
export function pairingsFor(recipe: FryerRecipe): FryerRecipe[] {
  const { data } = recipe;
  if (data.course === 'snack' || !keepsTemperature(recipe)) return [];
  const wanted = data.course === 'main' ? 'side' : 'main';
  const difference = (partner: FryerRecipe) => Math.abs(partner.data.ninja.minutes[0] - data.ninja.minutes[0]);
  return allRecipes
    .filter(isFryerRecipe)
    .filter((partner) => partner.data.course === wanted && keepsTemperature(partner))
    .toSorted((a, b) => difference(a) - difference(b))
    .slice(0, MAX_PAIRINGS);
}

export async function recipePaths() {
  const recipes = await getCollection('recipes');
  return langs.flatMap((lang) => recipes.map((recipe) => ({ params: { lang, slug: recipe.id }, props: { lang, recipe } })));
}
