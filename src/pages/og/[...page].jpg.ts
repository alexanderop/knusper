import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { formatMinutes } from '../../amount';
import { arrange } from '../../arrange';
import { langs, ui, type Lang } from '../../i18n';
import { drawDishCard, drawStickerCard, drawTilesCard, ogPath } from '../../og';
import { basics, recipeNutrition, totalMinutes, type Recipe } from '../../recipes';

const recipes = await getCollection('recipes');
const ingredients = await getCollection('ingredients');
const pictureOf = (recipe: Recipe) => `src/recipes/${recipe.id}.webp`;
const stickerOf = (id: string) => `src/ingredients/${id}.webp`;

function drawRecipe(recipe: Recipe, lang: Lang) {
  const { kcal, protein } = recipeNutrition(recipe).perPerson;
  const facts = [formatMinutes(totalMinutes(recipe)), `${Math.round(kcal)} kcal`, `${Math.round(protein)} g ${ui[lang].protein}`];
  return drawDishCard({ color: recipe.data.color, title: recipe.data.title[lang], facts }, pictureOf(recipe));
}

function drawHome(lang: Lang) {
  const t = ui[lang];
  const tiles = arrange(recipes, ({ data }) => data.color, [3]).map((recipe) => ({ file: pictureOf(recipe), color: recipe.data.color }));
  return drawTilesCard({ color: 'butter', brand: t.siteTitle, title: 'Knusper', facts: [`${recipes.length} ${t.recipes}`] }, tiles);
}

const drawPantry = (lang: Lang) =>
  drawStickerCard(
    { color: 'sky', title: ui[lang].pantryTitle, facts: [`${basics.length} ${ui[lang].ingredients}`] },
    basics.map(({ id }) => stickerOf(id)),
  );

const drawIngredients = (lang: Lang) =>
  drawStickerCard(
    { color: 'mint', title: `${ingredients.length} ${ui[lang].ingredients}`, facts: [ui[lang].calories, ui[lang].protein, ui[lang].fat] },
    ['bell-pepper', 'salmon', 'lemon', 'broccoli', 'egg', 'cherry-tomato', 'feta', 'pineapple', 'garlic'].map(stickerOf),
  );

interface Props {
  render: () => Promise<Buffer>;
}

export const getStaticPaths = () =>
  langs.flatMap((lang) =>
    [
      { page: '', render: () => drawHome(lang) },
      { page: 'pantry/', render: () => drawPantry(lang) },
      { page: 'ingredients/', render: () => drawIngredients(lang) },
      ...recipes.map((recipe) => ({ page: `recipes/${recipe.id}/`, render: () => drawRecipe(recipe, lang) })),
    ].map(({ page, render }) => ({
      params: { page: ogPath(lang, page).replaceAll(/^og\/|\.jpg$/gu, '') },
      props: { render },
    })),
  );

export const GET: APIRoute<Props> = async ({ props }) =>
  new Response(new Uint8Array(await props.render()), { headers: { 'content-type': 'image/jpeg' } });
