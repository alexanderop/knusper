import { defineConfig, fontProviders } from 'astro/config';
import { checkLinks } from './src/check-links.ts';
import { offline } from './src/offline.ts';

export default defineConfig({
  site: 'https://alexanderop.github.io',
  base: '/knusper',
  trailingSlash: 'always',
  i18n: {
    locales: ['en', 'de'],
    defaultLocale: 'en',
    // src/pages/index.astro picks the language, so Astro must not redirect by itself.
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  integrations: [checkLinks(), offline()],
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Sofia Sans Extra Condensed',
      cssVariable: '--font-display',
      weights: [800],
      styles: ['normal'],
      subsets: ['latin'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Sofia Sans',
      cssVariable: '--font-body',
      weights: [400, 700],
      styles: ['normal'],
      subsets: ['latin'],
    },
  ],
});
