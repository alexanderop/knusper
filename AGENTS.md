# Knusper: personal recipe collection

A static Astro site for any kind of meal, not only air fryer recipes. Each recipe is one YAML file with both languages in it.

## Add a recipe

1. Read the source: `pnpm recipe:read <url>` prints ingredients, steps, and times.
2. Create `src/recipes/<slug>.yaml`. Copy the structure of `src/recipes/beetroot-feta-walnuts.yaml`.
3. Reuse the ingredients in `src/ingredients/`. For a new one:
   - Create `src/ingredients/<name>.yaml` with `name` (English and German), `draw` (what the picture shows), `search` (Open Food Facts search words, or a category such as `categories:"en:feta"`), and `grams` (weight of one `tsp`, `piece`, and so on).
   - Run `pnpm ingredient:image --missing` and `pnpm ingredient:nutrition --missing`.
   - Check the product it picked. It is often wrong (sauce instead of vegetable, sugar instead of beetroot). Choose another with `pnpm ingredient:nutrition <name> --product <barcode>`, or change `search`.
   - Labels for oil and syrup give values per 100 ml. For those, set `per: 100 ml` and write the volume in ml into `grams`.
4. Draw the dish: `pnpm recipe:image <slug>` (about 1 minute, uses the Codex CLI).
5. Look at every new picture. Run the command again if it is wrong.
6. Run `pnpm check`. It fails on missing translations, unknown fields, missing pictures, contradictory nutrition, unused ingredients, and spelling mistakes. Add correct but unknown words to `cspell.json`.

## Recipe rules

- Take numbers from the source. Never invent temperatures or times.
- Write the steps in your own words, in English and German, and link the source. Never copy its text or photos.
- Keep `servings` and all amounts as in the source. The site converts them and starts at 2 people.
- Never write calories into a recipe. They are calculated from the ingredients, so give every ingredient with calories an amount if the source has one.
- Raw, cooked, dried, and canned foods are different ingredients, because their calories differ.
- In step texts, avoid totals that change with the number of people.
- Use metric units and °C (400 °F = 200 °C, 380 °F = 195 °C, 375 °F = 190 °C, 360 °F = 180 °C).
- One action per step. Give a step a `timer` (minutes) when the cook has to wait. Shaking or flipping starts a new step.
- When a time is a range, set `timer` to the shorter time and name the longer one in the text.
- `uses` lists the ingredient ids a step needs. If an ingredient is split across steps, list it twice with different ids.
- `method` is the main way of cooking: `airFryer`, `oven`, `stove`, or `noCook`. `temp` is its main temperature; leave it out for `stove` and `noCook`.
- `time.rest` is soaking, marinating, or chilling. Leave out `time.cook` when nothing is cooked.
- Quote any text with a comma, colon, or `#` in it.
- `color` is a name from `src/palette.ts`. Pick one that contrasts with the food.

## Where things are

- `src/content.config.ts`: recipe format and checks
- `src/nutrition.ts`: calorie calculation
- `src/i18n.ts`: interface texts in both languages
- `src/scripts/cook.ts`: cooking mode (steps, timers, alarm, screen stays on)
- `src/url.ts`: every internal link must use `url()`, because the site lives under `/knusper/`
- `src/check-links.ts`: fails the build on broken links
- `src/offline.ts`, `src/sw/sw.ts`: offline support, only active in a production build
- `scripts/`: recipe reader, image generators, and nutrition lookup

## Check changes

- `pnpm check` runs everything: formatting (Oxfmt), type-aware lint (Oxlint), spelling in English and German (CSpell), unused code (Knip), types, tests (Vitest), and the build. It must pass before a change is done.
- `pnpm fix` formats the code and applies safe lint fixes.
- `pnpm dev` is for editing. Use `pnpm build && pnpm preview` to test offline support.
- Do not switch off a lint rule to make the check pass. Fix the code.
- Put logic that can be tested without a browser in its own file with a `.test.ts` next to it, like `src/scripts/timer.ts`.

## Publishing

Every push to `main` runs `pnpm check` and then publishes to https://alexanderop.github.io/knusper/ (`.github/workflows/deploy.yml`).
