# Mobile Engineering Standards website

Astro site published to GitHub Pages at
https://theawesomenayak.github.io/mobile-engineering-standards/
via `.github/workflows/pages.yml` on every push to `main` that touches
the standards or the site.

## Contents and build

Standards Markdown is not copied by hand. `scripts/sync-docs.mjs` reads
`core/`, `platforms/`, `stacks/`, `tooling/`, `release/`, plus
`AGENTS.md` and `templates/README.md`, and generates the Astro content
collection under `src/content/docs/` (gitignored) with SEO frontmatter
and rewritten internal links.

```bash
npm ci
npm run dev      # syncs docs, then starts the dev server
npm run build    # syncs docs, then builds to dist/ with a sitemap
```

## SEO and discoverability

- Canonical URLs, Open Graph and Twitter cards, and per-page
  descriptions from doc frontmatter (generated during sync).
- Sitemap via `@astrojs/sitemap`, `robots.txt` with the sitemap URL.
- JSON-LD: WebSite with SearchAction sitewide, TechArticle per
  documentation page.
- Web app manifest with brand icons; semantic landmarks, skip link,
  visible focus states, and reduced-motion support in the stylesheet.
- Client-side search at `/search/` over every documentation page.

## Deployment

The Pages workflow needs Pages enabled once with source "GitHub Actions"
(repo Settings, Pages). After that, merges to `main` touching docs or
the site rebuild and redeploy automatically.
