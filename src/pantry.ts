/** From this many recipes on, an ingredient is worth having at home. */
const MIN_RECIPES = 2;

/** In how many recipes each ingredient appears. An ingredient that a recipe lists twice counts once. */
export function countRecipes(recipes: readonly string[][]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const ingredient of recipes.flatMap((ingredients) => [...new Set(ingredients)])) {
    counts.set(ingredient, (counts.get(ingredient) ?? 0) + 1);
  }
  return counts;
}

/** The things to always have at home, most used first. `lasting` names everything that keeps for weeks. */
export function basicsOf(recipes: readonly string[][], lasting: ReadonlySet<string>) {
  return [...countRecipes(recipes)]
    .map(([id, count]) => ({ id, count }))
    .filter(({ id, count }) => lasting.has(id) && count >= MIN_RECIPES)
    .toSorted((a, b) => b.count - a.count || a.id.localeCompare(b.id));
}

/** How many things are left to buy for a recipe on average, when everything in `atHome` is there. */
export function averageToBuy(recipes: readonly string[][], atHome: ReadonlySet<string>): number {
  const missing = recipes.map((ingredients) => new Set(ingredients.filter((id) => !atHome.has(id))).size);
  return Math.round(missing.reduce((sum, count) => sum + count, 0) / recipes.length);
}
