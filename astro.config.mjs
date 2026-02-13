import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://yahsan2.github.io',
  base: '/web',
  output: 'static',
  integrations: [sitemap()],
  i18n: {
    defaultLocale: 'ja',
    locales: ['ja'],
  },
});
