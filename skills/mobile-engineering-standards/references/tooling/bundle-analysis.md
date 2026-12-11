# Bundle and Artifact Analysis

Purpose: know what occupies the shipped artifact before size becomes a
problem. One method per artifact type:

## JavaScript and web bundles (Expo, Capacitor)

- Expo/Metro: build the production bundle (`npx expo export`) and inspect
  module sizes. Look for whole-library imports, duplicated utilities, and
  CommonJS dependencies where ESM equivalents exist.
- Capacitor web bundle: analyze the production build output (rollup or
  webpack stats) before `cap sync`. Route-level code splitting and lazy
  features keep the initial bundle honest.
- Rules for both: individual imports over barrel imports, no base64 assets
  in JS, no demo or source-map files in the shipped bundle.

## Android artifacts

- Android Studio APK Analyzer on the release AAB or APK: sort by size.
  Typically native `.so` files first, then assets, then DEX. Every top
  entry should be justifiable.
- Or CLI: `bundletool dump size --bundle=app.aab` for per-module sizes.
- Flutter: `flutter build apk --analyze-size` gives the Dart and native
  breakdown.

## iOS artifacts

- Xcode organizer size report per archive: app binary, frameworks, asset
  catalogs, and privacy manifest contributions. Compare against App Store
  Connect's reported download and installed sizes for the same build.
- Look for duplicated frameworks, unused slices in vendored binaries, and
  asset sets that conditional delivery should have thinned.

## Baseline tracking

`templates/scripts/size-report.mjs` (`.aab`, `.apk`, `.ipa`, JavaScript
bundle, or asset bundle) is the gate. It fails the build on growth:

```bash
# Record a baseline explicitly (known-good release artifact), keyed by
# app id + platform + artifact type inside one size-baseline.json:
node scripts/size-report.mjs app.aab --baseline --app-id myapp \
  --version 1.2.0 --build-number 42 --profile production

# CI gate with machine-readable output:
node scripts/size-report.mjs app.aab --check --json --strict \
  --threshold 10 --app-id myapp > size-report.json
```

Key facts:

- Baselines are independent per artifact type, platform, and application
  id. Recording one never overwrites another; one file can serve several
  apps in a monorepo.
- Each entry records app version, build number, git SHA (`--commit` or
  `$GITHUB_SHA`), build profile, raw artifact size, measurement
  timestamp, and baseline schema version (details in
  `core/performance-principles.md`).
- Raw artifact size is never store delivery size. Pass externally
  measured store and installed sizes with `--store-size-bytes` and
  `--installed-size-bytes` when you have them (from Play Console, App
  Store Connect, or a reference device), and budget them with
  `--max-store-bytes`.
- Exit codes: 0 ok, 1 gate failure (growth, budget, missing baseline in
  strict or check mode), 2 usage or validation error, 3 IO or corrupt
  baseline. Legacy v1 single-entry baseline files migrate automatically.
- Tests: `node --test templates/scripts/size-report.test.mjs` covers
  creation, comparison, threshold changes, per-type independence,
  missing and corrupt baselines, platform mismatch, and multi-app keys.

Commit baseline updates with the release PR that explains the change,
and check the top entries release over release in the project README
or release notes.
