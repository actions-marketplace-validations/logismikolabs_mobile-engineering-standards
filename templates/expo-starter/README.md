# Expo Starter Template

A small, production-shaped Expo starting point. It wires strict
TypeScript, Expo Router, and Hermes, plus SQLite, secure storage,
centralized networking, structured logging, shared UI states, tests, CI
gates, and size reporting.
No state-management, UI kit, networking, or animation libraries by default.

Version baseline was taken from the current `expo-template-blank-typescript`
release metadata (Expo SDK 58 line: Expo ~58.1.2, React 19.3.0,
React Native 0.88.2, TypeScript ~6.0.3). Expo moves fast; the adoption
steps below re-pin everything against the installed SDK before first use.

## Adoption sequence

Run these in order in the new project directory. Nothing here needs a
machine with a specific stack beyond Node 22 and, for iOS builds, Xcode
or an EAS macOS builder.

1. **Create the base app** (generates the current Expo template, lockfile,
   and platform scaffolding through CNG):

   ```bash
   npx create-expo-app@latest my-app --template blank-typescript
   cd my-app
   ```

2. **Overlay this starter** (safe to copy over; it replaces the template
   `app/`, config, and adds `src/`):

   ```bash
   cp -R /path/to/standards/templates/expo-starter/. .
   git checkout -- package.json 2>/dev/null || true
   ```

   Then merge the starter `package.json` dependencies and scripts into
   the generated one. The generated template versions win on conflict:
   they were pinned by `create-expo-app` for the installed SDK. Delete
   the generated static `app.json`: `app.config.ts` is the single config
   source, and Expo Doctor fails projects that carry both.

3. **Pin compatible native packages** (this resolves peer requirements
   such as screens, safe-area, linking, and the update runtime):

   ```bash
   npx expo install expo-router expo-secure-store expo-sqlite @react-native-async-storage/async-storage
   npx expo install --check
   ```

4. **Configure identity and updates**: set `name`, `slug`, bundle
   identifier, and Android package in `app.config.ts`; create the EAS
   project and paste the project id and update URL; rename the scheme.

5. **Environment**: copy `.env.example` to `.env` for local development.
   Real secrets go to EAS secrets or CI secrets, never into
   `EXPO_PUBLIC_*` variables.

6. **Install and verify**:

   ```bash
   npm install
   npm run check
   npx expo start
   ```

7. **Assets**: the starter ships generated placeholder icons
   (`assets/icon.png`, `assets/adaptive-icon.png`, `assets/splash.png`)
   so prebuild succeeds out of the box. Replace them with brand art
   generated through the asset factory (`../asset-factory/` in the
   standards repo), record entries in `assets-manifest.json`, and run
   `npm run assets:validate`.

8. **CI**: `.github/workflows/pr-check.yml` and
   `production-artifact.yml` are included. Replace the `SIZE_APP_ID`
   repository variable, set `BUILD_IOS=true` only when iOS builds are
   configured, and protect the `production` environment.

9. **First baseline**: build a production artifact and record it:

   ```bash
   node scripts/size-report.mjs path/to/app.aab --baseline --profile production
   node scripts/size-report.mjs path/to/app.ipa --baseline --profile production
   ```

   Commit `size-baseline.json` with the explaining PR.

## What is inside

| Path | Purpose |
|---|---|
| `app/` | Expo Router routes only: root layout with error boundary, one sample screen |
| `src/core/logger.ts` | Structured logging with secret redaction |
| `src/core/env.ts` | Typed environment, https enforced for the API base URL |
| `src/core/errors.ts` | `AppError` with separate user message and log metadata |
| `src/core/network.ts` | Fetch wrapper: timeout/abort, single-flight refresh hook, idempotent-only retries |
| `src/core/storage.ts` | Namespaced AsyncStorage for small non-sensitive values |
| `src/core/secure.ts` | SecureStore wrapper for tokens and small secrets |
| `src/core/db.ts` | expo-sqlite example with migration v1 and an index |
| `src/ui/StateViews.tsx` | Loading, error, and empty states used by every screen |
| `src/features/example/` | Sample screen exercising db, secure storage, and states |
| `__tests__/` | Logger redaction, env validation, network retry behavior |
| `scripts/` | `size-report.mjs`, `check-dependencies.mjs` (copied from standards templates) |
| `eas.json` | Development, preview, and production profiles (AAB for Android) |

## Deliberate omissions

- No Redux, Zustand, React Query, UI kit, or animation library. Add one
  only through the dependency policy in `../../core/dependency-policy.md`,
  with its size cost recorded.
- No fonts bundled. Add subsetted weights through the asset factory when
  the design needs them.
- No analytics or crash SDK. The production workflow and store consoles
  carry the minimum signals; add a crash reporter deliberately, with its
  native size impact recorded.

## Keeping the starter current

SDK upgrades follow `../../stacks/expo/upgrades-and-migrations.md` in
the standards repo. Re-run `npx expo install --check` after every Expo
upgrade and regenerate native projects through CNG rather than editing
generated folders.
