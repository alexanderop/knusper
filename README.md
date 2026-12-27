# Knusper

My favorite recipes, step by step, in English and German: **https://alexanderop.github.io/knusper/**

- One step per screen while cooking, with timers and only the ingredients you need right now
- Amounts and calories adjust to the number of people
- Works offline and installs like an app

Each recipe is one YAML file in [`src/recipes`](src/recipes). To add one, follow [AGENTS.md](AGENTS.md).

```sh
pnpm install
pnpm dev     # edit
pnpm check   # everything that has to pass before a push
```

## Credits

Every recipe is based on the source linked on its page and written in our own words. Nutrition data comes from [Open Food Facts](https://world.openfoodfacts.org), available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). The pictures are AI-generated.
