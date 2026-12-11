import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Published as a GitHub Pages project site:
// https://theawesomenayak.github.io/mobile-engineering-standards/
export default defineConfig({
  site: 'https://theawesomenayak.github.io',
  base: '/mobile-engineering-standards',
  trailingSlash: 'always',
  // Permanent redirects for any page that moves. URLS.md is the committed
  // list of published URLs; CI fails when the built sitemap drifts from it.
  redirects: {},
  integrations: [
    sitemap({
      changefreq: 'weekly',
      priority: 0.8,
      lastmod: new Date(),
    }),
  ],
});
