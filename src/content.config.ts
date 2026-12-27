import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { units } from './amount';
import { courses, diets, measures, methods, shelves, tipKinds } from './i18n';
import { fitsCalories } from './nutrition';
import { colors } from './palette';

const MAX_TITLE_WORD = 14;
const titleText = z
  .string()
  .min(1)
  .refine(
    (title) => title.split(/[\s-]/u).every((word) => word.length <= MAX_TITLE_WORD),
    `title words over ${MAX_TITLE_WORD} letters do not fit on a phone`,
  );
const title = z.strictObject({ en: titleText, de: titleText });

/** Every text exists in both languages. A missing translation fails the build. */
const text = z.strictObject({ en: z.string().min(1), de: z.string().min(1) });
const celsius = z.number().int().min(40).max(300);
const minutes = z.number().positive();

/** Nutrition per 100 g, looked up once per ingredient by `pnpm ingredient:nutrition`. */
const ingredients = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/ingredients' }),
  schema: z.strictObject({
    name: text,
    /** What the picture shows. */
    draw: z.string(),
    /** Where it is kept, for things that stay good for weeks. Shown on the pantry page once several recipes need it. */
    pantry: z.enum(shelves).optional(),
    search: z.string().optional(),
    /** Weight in grams of one unit, for example one teaspoon. */
    grams: z.partialRecord(z.enum(units), z.number().positive()).default({}),
    /** What the nutrition values refer to. Labels of oil and syrup use ml. */
    per: z.enum(['100 g', '100 ml']).default('100 g'),
    nutrition: z
      .strictObject({
        /** Barcode in Open Food Facts. Missing only for things without calories, such as water. */
        product: z.string().optional(),
        kcal: z.number().min(0).max(900),
        protein: z.number().min(0).max(100),
        carbs: z.number().min(0).max(100),
        fat: z.number().min(0).max(100),
        fiber: z.number().min(0).max(100),
      })
      .refine(fitsCalories, 'kcal does not fit protein, carbs, fat, and fiber'),
  }),
});

const recipes = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/recipes' }),
  schema: ({ image }) =>
    z
      .strictObject({
        title,
        summary: text,
        source: z.strictObject({ name: z.string(), url: z.url() }),
        image: image(),
        imagePrompt: z.string(),
        color: z.enum(colors),
        diet: z.enum(diets),
        servings: z.number().int().positive(),
        time: z.strictObject({ prep: minutes, rest: minutes.optional(), cook: minutes.optional() }),
        method: z.enum(methods),
        temp: celsius.optional(),
        /** What the dish is in a meal. Mains and sides are suggested together for the two drawers. */
        course: z.enum(courses),
        /** Settings for the Ninja Double Stack XL. */
        ninja: z
          .strictObject({
            minutes: z.tuple([minutes, minutes]),
            plate: z.enum(['upper', 'lower']),
            /** How many people one drawer feeds with the food in one layer. */
            peoplePerDrawer: z.number().int().positive(),
            /** `chart`: based on Ninja's cooking chart. `source`: the chart has no such food. */
            basis: z.enum(['chart', 'source']),
          })
          .optional(),
        ingredients: z.array(
          z
            .strictObject({
              id: z.string(),
              /** File name in src/ingredients/. Gives the picture and the nutrition. */
              item: reference('ingredients'),
              amount: z.number().positive().optional(),
              unit: z.enum(units).optional(),
              /** For ingredients that the source gives no amount for. */
              measure: z.enum(measures).optional(),
              /** Edible weight of one unit when it differs from the ingredient file, for example a large onion or meat with bones. */
              grams: z.number().positive().optional(),
              name: text,
            })
            .refine((item) => (item.amount === undefined) === (item.unit === undefined), 'amount and unit belong together')
            .refine((item) => (item.amount === undefined) !== (item.measure === undefined), 'needs either "amount" or "measure"'),
        ),
        steps: z
          .array(
            z.strictObject({
              title: text,
              text,
              uses: z.array(z.string()).default([]),
              temp: celsius.optional(),
              timer: minutes.optional(),
            }),
          )
          .min(1),
        /** Only what the source says. */
        tips: z.partialRecord(z.enum(tipKinds), text).optional(),
        /** Our own ideas for more protein. Amounts are for one person. */
        protein: z
          .array(
            z.strictObject({
              item: reference('ingredients'),
              amount: z.number().positive(),
              unit: z.enum(units),
              diet: z.enum(diets),
              text,
            }),
          )
          .min(1)
          .optional(),
      })
      .superRefine((recipe, context) => {
        const known = recipe.ingredients.map((item) => item.id);
        const used = recipe.steps.flatMap((step) => step.uses);
        const report = (message: string) => {
          context.addIssue({ code: 'custom', message });
        };
        const boosts = recipe.protein ?? [];
        const meatless = recipe.diet === 'vegan' || recipe.diet === 'vegetarian';
        if (meatless && boosts.some(({ diet }) => diet === 'meat' || diet === 'fish'))
          report('protein ideas for a meatless recipe must be meatless');
        if (recipe.diet === 'vegan' && boosts.length > 0 && boosts.every(({ diet }) => diet !== 'vegan')) {
          report('a vegan recipe needs at least one vegan protein idea');
        }
        const { ninja, temp, method } = recipe;
        if (method === 'airFryer' && (!ninja || temp === undefined)) report('air fryer recipes need "ninja" and "temp"');
        const fryerMinutes = recipe.steps.reduce((sum, step) => sum + (step.temp === undefined ? 0 : (step.timer ?? 0)), 0);
        if (ninja && ninja.minutes[0] !== fryerMinutes) {
          report(`ninja.minutes starts at ${ninja.minutes[0]}, but the timers of the steps with "temp" add up to ${fryerMinutes}`);
        }
        for (const id of known.filter((name, index) => known.indexOf(name) !== index)) report(`ingredient id "${id}" appears twice`);
        for (const id of used.filter((name) => !known.includes(name))) report(`a step uses "${id}", which is not an ingredient`);
        for (const id of known.filter((name) => !used.includes(name))) report(`ingredient "${id}" is not used in any step`);
      }),
});

export const collections = { ingredients, recipes };
