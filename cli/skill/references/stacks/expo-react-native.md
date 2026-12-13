# Stack: Expo / React Native

Status: **piloted**.

This track carries the measured baseline for the universal budgets
(production AAB baselines, Galaxy A15 testing).

Platform rules: `platforms/android.md`, `platforms/ios.md`.

Universal budgets: `core/performance-principles.md`.

## Detailed Expo standards

This overview stays short on purpose. Implementation depth lives in
[`stacks/expo/`](expo/architecture.md):

- [`expo/architecture.md`](expo/architecture.md): CNG, config plugins,
  New Architecture, navigation choice, module boundaries.
- [`expo/app-size.md`](expo/app-size.md): bundle and native footprint,
  splits, fonts, release analysis.
- [`expo/performance.md`](expo/performance.md): startup anatomy, thread
  discipline, the low-end measurement protocol.
- [`expo/asset-management.md`](expo/asset-management.md): asset layout,
  formats, loading, and the manifest.
- [`expo/animations-and-games.md`](expo/animations-and-games.md): native
  driven animation, Skia thresholds, game loop discipline.
- [`expo/offline-and-storage.md`](expo/offline-and-storage.md): storage
  selection table, SQLite and SecureStore discipline, offline queues.
- [`expo/upgrades-and-migrations.md`](expo/upgrades-and-migrations.md):
  the safe SDK upgrade process, step by step.
- [`expo/expo-updates.md`](expo/expo-updates.md): runtime versions,
  channels, rollback, and production safeguards for EAS Update.

## Project setup

- Latest stable Expo SDK; Expo development builds, never Expo Go, for
  production-oriented development.
- Prefer Continuous Native Generation (CNG) and config plugins. Configure
  native behavior through `app.json` or `app.config.ts` and plugins;
  avoid hand-editing generated `android/` and `ios/` projects, and verify
  the generated build instead.
- TypeScript strict (`templates/expo/tsconfig.strict.json`): strict,
  `noImplicitAny`, `noUnusedLocals`, `noUnusedParameters`. Avoid `any`.
- One navigation solution per app (Expo Router or React Navigation),
  native stack where appropriate, lazy loaded screens.

## Size

- Hermes on for release builds; verify in build output.
- JavaScript bundle discipline: tree-shakeable ESM, individual imports
  over whole library imports, no base64 images in JS, no duplicate utility
  implementations. Profile the bundle before adding major libraries
  (`tooling/bundle-analysis.md`).
- Assets: compress before adding; WebP raster, SVG for icons and vector
  illustration (AVIF only where the pipeline and devices support it);
  512 to 1024 px is usually sufficient; only used font weights; no 4K
  images in thumbnails; delete unused and duplicate assets. Large content
  loads on demand.
- Android: see `platforms/android.md` (AAB, R8 verification, splits).
  iOS: see `platforms/ios.md` (IPA, thinning, asset catalogs). Measure
  with `templates/scripts/size-report.mjs` on both artifacts.

## Rendering and animation

- Functional components and hooks; small focused components; no components
  defined inside other components; stable list keys. Keep state local (see
  `core/networking-and-data.md`); memoize only where profiling shows a win.
- No expensive work or object churn during render. Clean up subscriptions,
  listeners, and timers; never set state after unmount.
- Animations: native driven by default, Reanimated only for complex
  interactive animation. Animate transform and opacity, not layout
  properties. Minimize shadows, blur, gradients, and deep View nesting.
  Use `StyleSheet.create` or the project's single styling solution, not
  complex dynamic styles per render.
- Never trigger a React re-render per animation frame. High frequency
  visual state lives in refs, native drivers, Skia, or Canvas.
- Choose the simplest sufficient renderer: standard RN components for
  simple UI and puzzle games; Skia or Canvas for many animated objects;
  Three.js/WebGL only for real 3D. Game logic stays separate from
  rendering, with a controlled loop that pauses on background.

## Lists and media

- `FlatList` or `SectionList` for large data; FlashList only when
  profiling shows list rendering is the bottleneck. Never `ScrollView`
  with `.map()` for thousands of items. Tune `initialNumToRender`,
  `maxToRenderPerBatch`, `windowSize`, and `getItemLayout` on device;
  test `removeClippedSubviews` before enabling.
- `expo-image` for caching and placeholders in image heavy UI. Thumbnails
  sized to display size; full resolution only on demand. Stop audio and
  release media when leaving a screen.

## Startup and memory

- Startup: minimal work before first render, deferred service init,
  lazy screens, efficient font loading, no artificial splash delays
  (budgets in `core/performance-principles.md`).
- Memory: release large objects, no retained screen data, subscriptions
  cleaned up, pagination instead of loading everything into memory.
- Storage: AsyncStorage for small non-sensitive data, SQLite (for example
  `expo-sqlite`) for structured data with indexes and migrations,
  SecureStore on both platforms for small sensitive values. Never secrets
  in AsyncStorage. On iOS, SecureStore maps to Keychain (see
  `core/security.md`).

## Build and release

- EAS Build with development, preview, and production profiles
  (`templates/expo/eas.profiles.json`), or local Gradle and Xcode builds
  from the CNG output. Both pipelines converge on the gates in
  `release/release-checklist.md`.
- iOS: EAS or local Xcode handles certificates and provisioning; confirm
  dSYM upload and privacy manifest presence in App Store Connect
  (`platforms/ios.md`). Android: AAB output and signing per
  `platforms/android.md`.
- CI: `templates/expo/check.yml` runs the same `npm run check` locally
  and in CI so gates cannot drift (`tooling/ci-gates.md`).

## Profiling

- Hermes sampling profiler and React Native DevTools for JS thread work;
  Android Studio CPU profiler and Perfetto for the UI thread; `flipper`
  style network and layout inspection in development builds only, never
  in release. On iOS, the Xcode debugger and Instruments time profiler
  for native hot spots.
