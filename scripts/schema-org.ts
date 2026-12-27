type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null;

const asList = (value: unknown): unknown[] => {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
};

function findRecipe(node: unknown): Json | undefined {
  if (!isObject(node)) return undefined;
  if (asList(node['@type']).includes('Recipe')) return node;
  for (const value of Object.values(node)) {
    const found = findRecipe(value);
    if (found) return found;
  }
  return undefined;
}

function flattenSteps(steps: unknown): unknown[] {
  return asList(steps).flatMap((step) => {
    if (!isObject(step)) return [step];
    return step['itemListElement'] === undefined ? [step['text'] ?? step['name']] : flattenSteps(step['itemListElement']);
  });
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // Some pages publish broken JSON next to a valid block.
    return null;
  }
}

/** Finds the schema.org recipe that most recipe pages publish for search engines. */
export function extractRecipe(html: string) {
  const recipe = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/giu)]
    .map(([, json = '']) => findRecipe(parseJson(json)))
    .find((found) => found !== undefined);
  return (
    recipe && {
      name: recipe['name'],
      author: asList(recipe['author']).flatMap((author) => (isObject(author) && author['name'] !== undefined ? [author['name']] : [])),
      yield: recipe['recipeYield'],
      prepTime: recipe['prepTime'],
      cookTime: recipe['cookTime'],
      totalTime: recipe['totalTime'],
      ingredients: recipe['recipeIngredient'],
      steps: flattenSteps(recipe['recipeInstructions']),
      nutrition: recipe['nutrition'],
    }
  );
}
