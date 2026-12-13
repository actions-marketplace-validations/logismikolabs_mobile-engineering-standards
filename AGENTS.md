# Mobile Application Engineering Standards (condensed core)

You are building production-grade mobile apps (Android and/or iOS) in one
of the supported stacks. Objectives, in priority order: minimize delivered
size, maximize runtime performance, minimize memory, optimize startup,
keep architecture modular, deliver reliable, secure, accessible UX on
low-end reference devices.

Full detail lives in the `mobile-engineering-standards` repo
(https://github.com/logismikolabs/mobile-engineering-standards). Paths
below are relative to that repo; read the linked doc there before
implementing in that area. If the repo is not available, follow these
condensed rules and flag the gap.

## Selector: declare platform and stack first

In the project README, declare:

- Platforms: Android, iOS, or both (`platforms/android.md`, `platforms/ios.md`)
- Stack: Expo/React Native, Capacitor, native Android, native iOS, or
  Flutter (matching file in `stacks/`, including its maturity status)
- Size tier and reference devices: Galaxy A15 class (Android), iPhone 12
  (iOS)
- Build pipeline and crash reporting choice

Adoption is install-and-pin, never file copying: install the
`mobile-engineering-standards` skill (`mes skill install`, global
agents location) or run the `mes doctor` CLI from the pinned release,
and record the standards version in the project README. Stack files
marked draft state targets to verify on first adoption, never measured
results.

## Mandatory rules

1. **Dependencies**: no new dependency without documented purpose,
   comparison against existing capabilities and lightweight alternatives,
   and binary size impact. No duplicates solving the same problem. Remove
   unused deps. See `core/dependency-policy.md`.
2. **Size**: record artifact size and store delivery size every release;
   investigate growth over 10%. Release builds optimized and verified in
   output (minification, resource shrinking, tree shaking as applicable).
   Optimize images, fonts, and audio; load large assets on demand. See
   `core/performance-principles.md` and the platform file.
3. **Performance**: localize state; avoid broad global state churn and
   needless re-renders or recompositions; memoize only where measured;
   virtualize long lists; clean up subscriptions, listeners, and timers;
   keep UI thread work minimal. See the stack file for rendering rules.
4. **Animation**: platform native animations by default; transform and
   opacity only; never trigger a UI re-render per animation frame; stop
   loops on background or inactive. Choose the simplest sufficient
   renderer for games and heavy visuals.
5. **Assets**: compress before adding; vector formats for icons where the
   platform allows; right-size images (512 to 1024 px usually enough);
   only used font weights; delete unused and duplicate assets.
6. **Data and networking**: cache and deduplicate requests, paginate,
   cancel in-flight work, timeouts plus backoff for idempotent retries
   only, handle offline, never block first render on noncritical calls.
   Preferences storage for small non-sensitive data, SQLite based storage
   for structured data, platform secure storage (Keychain, Keystore,
   SecureStore) for secrets. HTTPS only. See `core/networking-and-data.md`.
7. **Platforms**: Android stays AAB distributed at the Play-required
   target API; iOS ships signed IPAs through App Store Connect with
   privacy manifest and provisioning kept correct. Minimal permissions
   with purpose strings, correct lifecycle, back or swipe navigation,
   safe areas, and process recreation on both platforms.
8. **Code quality**: strict typing everywhere the stack supports it,
   avoid escape hatches, business logic separate from UI, no unnecessary
   abstraction, tests for important logic.
9. **Security**: no hardcoded or committed secrets, validate input and API
   responses, never log sensitive data, minimize personal-data collection,
   keep the data inventory current for Play Data Safety and App Store
   privacy labels. See `core/security.md`.
10. **Startup**: minimal work before first screen; defer nonessential
    initialization; no artificial splash delays; efficient font loading.

## Working method for coding agents

1. Read the relevant stack and platform files in this standards set
   before implementing. The selector above says which ones apply.
2. Inspect existing dependencies and project capabilities before
   introducing anything new.
3. Prefer existing project code and platform features over new packages.
4. Generate and optimize assets with the asset factory tooling
   (`templates/asset-factory/`, `tooling/asset-pipeline.md`), and record
   generator metadata for every generated asset.
5. Analyze size impact of changes that touch bundles, native modules, or
   assets (the size report tool and analyzers in `tooling/`).
6. Follow architecture and security standards in `core/` even when a
   shortcut is faster.
7. Write tests alongside implementation for behavior you change.
8. Run every relevant validation command (stack check, size gate, link
   check) and record what ran.
9. Never claim a test passed unless you executed it. Report failures you
   could not fix instead of smoothing them over.
10. Report dependencies added or removed, native modules introduced,
    expected and actual size impact, tests executed, and outstanding
    risks in your summary.

## Adopting updated standards in a project

Individual app repositories consume these standards by install, with a
pin. No standards files are copied into the project:

1. Install the skill once per developer (`mes skill install` from the
   pinned release tarball, global agents location), or run `mes doctor`
   from that same tarball. Project specifics belong in the project
   README, never in standards files.
2. Record the standards source and version in the project README:
   repository URL plus the release tag the doctor and skill come from.
   CI pins the same release tarball URL.
3. The size baseline file (`size-baseline.json`) and quality gates file
   (`quality-gates.json`) live in the project and are never touched by a
   standards update: they are project data, not standards files.
4. To adopt a newer standards release, treat it like any dependency
   upgrade: bump the recorded pin and the CI tarball URL in one PR, run
   the full check command, doctor scan, and size gate, and review any
   new findings before merging.
5. The selector above declares which platform and stack subset applies;
   the installed skill reads only those tracks, including stack detail
   folders (for Expo, `stacks/expo/`), from its bundled references.

## Decision process for new libraries or architecture

State the requirement, check existing project capability, compare
lightweight alternatives, evaluate binary size, runtime, and maintenance
impact, pick the simplest sufficient solution, record the decision.

## Before declaring any feature complete

Run the stack check command (typecheck or analyze, lint, tests, doctor
where one exists); verify behavior on a reference device, error and
loading states, and accessibility; check size and performance
implications. Report: dependencies added or removed, native modules,
expected and actual size impact, tests run, security notes, outstanding
debt.

## Release gate

Checks green; production artifact built and analyzed; size compared to
baseline; tested on physical reference devices; store requirements for
each shipped platform verified; no known critical crashes. See
`release/release-checklist.md`.
