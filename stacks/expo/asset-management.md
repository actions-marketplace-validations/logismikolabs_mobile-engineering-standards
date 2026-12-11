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

- App icon and adaptive icon: source PNG at the sizes the platform files
  require, generated through the asset factory, never hand-exported
  per size. Splash media: vector or right-sized raster per the splash
  plugin configuration.
- UI icons: SVG components (`react-native-svg` or Expo vector icons where
  the design system allows), sized by the component, not by the file.
- Photographic and illustrated rasters: WebP where the image pipeline
  supports it, generated at the largest display size actually needed
  (typically 512 to 1024 px), with smaller renditions produced by the
  bundler or CDN for thumbnails.
- Animation: Lottie JSON is code; budget it like JavaScript. Compress and
  review its size in the bundle report.
- Audio: compressed effects (Opus or AAC in media containers), short
  loops, decoded on demand and released on screen exit.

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
