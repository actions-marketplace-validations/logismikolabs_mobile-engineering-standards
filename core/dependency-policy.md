# Dependency Policy

Every dependency must earn its place in the binary.

## Before adding

Answer in the PR (use the stack's PR template under `templates/`):

1. What requirement does this satisfy?
2. Can existing project capabilities (RN built-ins, Expo SDK modules)
   satisfy it?
3. Which lightweight alternatives does the comparison cover?
4. Binary size impact: JS bundle delta and native `.so` delta (check the
   package's native footprint / transitive native deps).
5. Runtime and maintenance implications.

Prefer Expo SDK modules and RN built-ins. Prefer tree-shakeable ESM;
avoid importing whole utility libraries for one function (import
individually where supported). Avoid shipping polyfills you don't need.

## Known size traps

Native-heavy libraries (Reanimated + Worklets + Gesture Handler, Skia,
full UI kits, analytics/crash SDKs) each add native binaries. A
"simple app < 15 MB" budget generally cannot include Skia or a full UI
library. Such additions require the size note above and, if the budget
breaks, an explicit tier change in the project README.

Never install two libraries solving the same problem (two navigation,
image, or state libraries). Remove unused dependencies; audit with the
steps in `tooling/dependency-audit.md` (not part of `npm run check`; run
it per release and whenever `package.json` changes). Pin production
dependency versions; commit lockfiles.

## Approved-by-default vs needs justification

- **Default OK:** first-party platform and framework modules (Expo SDK,
  Capacitor core plugins, AndroidX, Apple frameworks, Flutter packages
  from the framework team).
- **Justify in PR:** Reanimated, FlashList, Zustand, SQLite, Capacitor
  community plugins, crash reporting and analytics SDKs.
- **Strong justification plus tier impact:** Skia, Three.js, game engines,
  full UI libraries, Redux, any SDK that vendors its own native binaries.
