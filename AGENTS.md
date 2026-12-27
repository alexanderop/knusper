# Knusper: personal recipe collection

A static Astro site for any kind of meal, not only air fryer recipes. Each recipe is one YAML file with both languages in it.

## Add a recipe

1. Read the source: `pnpm recipe:read <url>` prints ingredients, steps, and times.
   For a YouTube video, read the description and captions with `yt-dlp --skip-download`. If amounts or pieces are missing, look at the video frames.
2. Create `src/recipes/<slug>.yaml`. Copy the structure of `src/recipes/beetroot-feta-walnuts.yaml`.
3. Reuse the ingredients in `src/ingredients/`. For a new one:
   - Create `src/ingredients/<name>.yaml` with `name` (English and German), `draw` (what the picture shows), `search` (Open Food Facts search words, or a category such as `categories:"en:feta"`), and `grams` (weight of one `tsp`, `piece`, and so on).
   - If it keeps for weeks at home, set `pantry`: `spices`, `sauces`, `dry`, or `fresh`. The page "Always at home" lists it by itself once two recipes use it.
   - Run `pnpm ingredient:image --missing` and `pnpm ingredient:nutrition --missing`.
   - Check the product it picked. It is often wrong (sauce instead of vegetable, sugar instead of beetroot). Choose another with `pnpm ingredient:nutrition <name> --product <barcode>`, or change `search`.
   - Labels for oil and syrup give values per 100 ml. For those, set `per: 100 ml` and write the volume in ml into `grams`.
4. Draw the dish: `pnpm recipe:image <slug>` (about 1 minute, uses the Codex CLI).
5. Look at every new picture. Run the command again if it is wrong.
6. Run `pnpm check`. It fails on missing translations, unknown fields, missing pictures, contradictory nutrition, unused ingredients, and spelling mistakes. Add correct but unknown words to `cspell.json`.

## Recipe rules

- Take numbers from the source or from the Ninja chart below. Never invent temperatures or times.
- Write the steps in your own words, in English and German, and link the source. Never copy its text or photos.
- Keep `servings` and all amounts as in the source. The site converts them and starts at 2 people.
- Never write calories into a recipe. They are calculated from the ingredients, so give every ingredient with calories an amount if the source has one.
- If the source gives no amount, set `measure` instead of `amount` and `unit`: `toTaste`, `little`, `few`, `handful`, or `toServe`. Leave those words out of the `name`.
- `tips` is optional: `storage`, `reheat`, `freeze`, and `swap`. Take them only from the source. Leave out what it does not say.
- A recipe with less than 25 g of protein per person needs `protein`: ideas for more, with an `amount` for one person. The build fails without them and calculates what each idea adds. These are our own ideas, so they need no source, but they must fit the dish. Meatless recipes only get meatless ideas, and vegan recipes at least one vegan idea.
- Raw, cooked, dried, and canned foods are different ingredients, because their calories differ.
- For meat with bones, set `grams` on the recipe ingredient to the edible share of a gram, such as `grams: 0.55` for wings.
- In step texts, avoid totals that change with the number of people.
- Use metric units and °C (400 °F = 200 °C, 380 °F = 195 °C, 375 °F = 190 °C, 360 °F = 180 °C).
- One action per step. Give a step a `timer` (minutes) when the cook has to wait. Shaking or flipping starts a new step.
- When a time is a range, set `timer` to the shorter time and name the longer one in the text.
- `uses` lists the ingredient ids a step needs. If an ingredient is split across steps, list it twice with different ids.
- `method` is the main way of cooking: `airFryer`, `oven`, `stove`, or `noCook`. `temp` is its main temperature; leave it out for `stove` and `noCook`.
- `time.rest` is soaking, marinating, or chilling. Leave out `time.cook` when nothing is cooked.
- Quote any text with a comma, colon, or `#` in it.
- Words in a title have at most 14 letters, so they fit on a phone.
- `color` is a name from `src/palette.ts`. Pick one that contrasts with the food.

## The air fryer: Ninja Double Stack XL (SL400)

All air fryer recipes are written for this model. Its official quick start guide is the source: https://cdn.shopify.com/s/files/1/0282/2625/6999/files/SL400-Quick_Start_Guide.pdf

- It has two drawers (zones), each with a crisper plate and a stacked meal rack. It needs no preheating, so never write a preheating step.
- Crisper plate: `upper` for fish, meat, and tofu, `lower` for vegetables.
- Look up the food in the guide's air fry chart (pages 20 to 25). Use that temperature and time with `basis: chart`. Smaller amounts and pieces may start a little earlier. If the chart has no such food, keep the source's values with `basis: source`.
- `ninja.minutes` is `[shortest, longest]`. The timers of all steps with `temp` must add up to the shortest.
- `peoplePerDrawer` comes from the amounts in the chart. The site then tells the cook when to use both drawers (MATCH).
- `course` is `main`, `side`, or `snack`. Mains and sides are suggested together with SYNC automatically.
- Use baking paper only for sticky doughs, never for food that should get crisp. Cut it to fit, always weigh it down with food, and stay at or below 220 °C. Loose paper can fly into the heating element.
- Write "drawer", not "basket". Meat is done at the core temperature, not at the time. Poultry needs 74 °C.
- For an oven recipe the manual says to lower the temperature by 10 °C.

## Where things are

- `src/content.config.ts`: recipe format and checks
- `src/ninja.ts`: drawer and SYNC rules
- `src/nutrition.ts`: calorie calculation
- `src/i18n.ts`: interface texts in both languages
- `src/arrange.ts`: orders the tiles of the start page, so that equal colors never touch
- `src/scripts/filter.ts`: search and filters of the start page, kept in the address (`?q=`, `diet=`, `show=`)
- `scripts/make-icons.ts`: draws the icons (`pnpm icon:image filters` or `details`). A new filter or kind of tip needs an icon.
- `src/og.ts`, `src/pages/og/`: draw the preview picture (1200 × 630) that chat apps show for a shared link, one per page and language. New recipes get theirs in the build. A page without one fails the build.
- `src/pantry.ts`: picks the things to always have at home by counting the recipes (page `pantry/`)
- `src/schema.ts`: recipe data for search engines and recipe apps (JSON-LD)
- `src/scripts/cook.ts`: cooking mode (steps, timers, alarm, screen stays on)
- `src/url.ts`: every internal link must use `url()`, because the site lives under `/knusper/`
- `src/check-links.ts`: fails the build on broken links
- `src/offline.ts`, `src/sw/sw.ts`: offline support, only active in a production build
- `scripts/`: recipe reader, image generators, and nutrition lookup

## Interactive controls: UI SDK

Controls with keyboard, focus, or screen reader behavior use the web components from `@ui-sdk/web` (still in beta). Current uses: number input (people), input (search), segmented control (diet), toggle group (time and course), button (share, copy, reset, surprise), collapsible (calories per ingredient), checkbox group and meter (pantry), stepper (cooking), toast (link or ingredients copied).

- Before you add or change one, read `node_modules/@ui-sdk/web/docs/llms.txt` and the page of that component in `docs/components/`.
- The components have no styles. Style them by their `ui-*` tags and `data-*` state attributes in `src/styles/global.css`.
- Import only the components a page needs. Keep native elements where they are enough, such as links and checkboxes.

## Check changes

- `pnpm check` runs everything: formatting (Oxfmt), type-aware lint (Oxlint), spelling in English and German (CSpell), unused code (Knip), types, tests (Vitest), and the build. It must pass before a change is done.
- `pnpm fix` formats the code and applies safe lint fixes.
- `pnpm dev` is for editing. Use `pnpm build && pnpm preview` to test offline support.
- Do not switch off a lint rule to make the check pass. Fix the code.
- Put logic that can be tested without a browser in its own file with a `.test.ts` next to it, like `src/scripts/timer.ts`.

## Publishing

Every push to `main` runs `pnpm check` and then publishes to https://alexanderop.github.io/knusper/ (`.github/workflows/deploy.yml`).
