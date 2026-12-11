# Expo Asset Management

The universal standard is `../../core/asset-management.md`; tooling is
`../../tooling/asset-pipeline.md`. This file covers Expo specific wiring.

## Where assets live

- `src/assets/` (or `assets/` if the project started there) organized by
  category: `icons/`, `images/`, `fonts/`, `media/`, `lottie/` where used.
- Every bundled asset is listed in the project asset manifest
  (`assets-manifest.json`, schema in `../../templates/asset-factory/`).
  What is not in the manifest does not ship; the validator in CI enforces
  dimensions, formats, sizes, duplicates, and missing references.
- Remote assets (content packs, store art, marketing imagery) stay out of
  the bundle and load through `expo-image` with cache policies.

## Formats by purpose

Format choices per category live in the core standard
([`core/asset-management.md`](../../core/asset-management.md)): optimized SVG for UI
icons, WebP for raster imagery, compressed audio, subsetted fonts. This
file covers only Expo specific wiring: where files sit in the project,
how the bundler and splash configuration consume them, and how they load
at runtime.

## Loading discipline

- Critical assets (first screen, brand marks) bundle locally. Everything
  else loads progressively with placeholders.
- Fonts load through `expo-font` with the splash gate in `_layout`
  released only when the first screen can render; load only used weights.
- `expo-image`: set cache policy per use case, supply placeholders for
  list media, and never decode full resolution images into thumbnails.

## Generation

Use the asset factory in `../../templates/asset-factory/`: deterministic
SVG generation, procedural raster generation, and the manifest validator.
Game sprites and textures follow the atlas rules in
`animations-and-games.md`. AI generation stays local and optional for
concept art; production UI and game assets prefer deterministic sources
so regeneration is reviewable in git.
