# Expo Application Size

Detail companion to [`architecture.md`](architecture.md). Budgets and
measurement rules: `../../core/performance-principles.md`. Platform
mechanics: `../../platforms/android.md`, `../../platforms/ios.md`.

## JavaScript bundle

- Inspect the production bundle before adding libraries:
  `npx expo export` plus the module analysis in
  `../../tooling/bundle-analysis.md`.
- Prefer tree-shakeable ESM and individual imports. Whole-library imports
  of utility, icon, or chart packages are the most common silent bloat.
- Hermes bytecode is denser than source JavaScript but not free: bundle
  size still scales with code shipped. Code split by route (Expo Router
  lazy screens) and defer heavy features behind dynamic imports.
- No base64 assets in JS. Images and fonts ship as files (see
  `asset-management.md` in this folder and `../../core/asset-management.md`).

## Native footprint

- List every native module with its platform binary cost. Reanimated,
  Worklets, Gesture Handler, Skia, and full UI kits each add native
  libraries on both platforms; they need the recorded justification from
  `../../core/dependency-policy.md`.
- Check transitive native dependencies when adding a package. A small
  JavaScript wrapper can pull a large native SDK (analytics, ads, maps).
- Android: verify R8 and resource shrinking actually ran in the release
  AAB (APK Analyzer), and rely on App Bundle ABI, density, and language
  splits rather than excluding architectures by hand.
- iOS: read the Xcode organizer size report per archive; static linking
  and dead code stripping keep unused code out of the IPA.

## Fonts and images

- Subset fonts to used weights and glyphs; variable fonts only when the
  font files shrink the total. One copy of each font, loaded through
  `expo-font` with the splash held correctly.
- Images: WebP for raster, SVG for icons and illustration, right-sized to
  display dimensions. Oversized images decoded at full resolution cost
  memory long before they cost storage.

## Optional features

- Large or rarely used features load on demand: lazy routes, dynamic
  imports, EAS Update delivered JavaScript for web-like content, and
  downloaded content packs for media.
- Native code cannot be downloaded. Anything requiring native changes
  ships through a store release with a new runtime version.

## Release analysis checklist

1. Build the production artifact (AAB, IPA, or both).
2. Run `scripts/size-report.mjs --check --strict --json` per artifact
   type against its independent baseline.
3. Inspect the largest modules and libraries in the analyzer output.
4. Record store delivery sizes from the consoles when available, with
   `--store-size-bytes`, and update baselines in the release PR with
   reasons for any growth.
