# Expo Upgrades and Migrations

An SDK upgrade is a release, not a dependency bump. This process keeps
it boring. No step hardcodes an SDK version; always work from the current
[Expo SDK release notes](https://expo.dev/changelog) and the compatibility
matrix `npx expo-doctor` enforces.

Expo ships roughly three SDK releases a year, and each SDK targets one
React Native version, so an SDK upgrade is also a React Native upgrade
(SDK 58 targets React Native 0.88 and iOS 27).
Plan the upgrade cadence accordingly: skipping SDK generations means
crossing several React Native majors in one step.

## Safe upgrade process

1. **Read the SDK release notes.** Note breaking changes, deprecated
   APIs, React and React Native versions, and native module requirements
   before touching the project.
2. **Check compatibility.** Run `npx expo-doctor` on the current project,
   then use `npx expo install --check` to see the versions the new SDK
   expects. Confirm every native dependency in `package.json` has a
   New Architecture compatible release.
3. **Branch and snapshot.** Work on a dedicated upgrade branch. Record
   current production artifact sizes, cold start, and crash-free rates
   from the release before the upgrade; compare against them afterward.
4. **Upgrade in the documented order.** Update Expo packages with
   `npx expo install expo@<new-sdk> react react-native ...` following
   the SDK upgrade guide, never by hand editing version numbers across
   `package.json` one package at a time.
5. **Regenerate native projects.** With CNG, delete generated `android/`
   and `ios/` outputs (or run prebuild clean) so config plugins rebuild
   them against the new SDK. Hand edits belong in config plugins; the
   rebuild exposes any that sit in generated folders.
6. **Build all variants.** Development build first on both platforms,
   then preview, then production profiles. A variant that will not build
   is a finding, not a delay to skip.
7. **Run Expo Doctor and the full check command** (`typecheck`, lint,
   tests) plus the size gate against the pre-upgrade baseline.
8. **Regression test on physical devices.** Both reference devices,
   upgrade install over the previous production build (data must
   survive), core flows, deep links, offline queue, and any native
   modules touched by the release notes.
9. **Record deltas.** Artifact sizes, cold start, and any frame or memory
   changes go in the upgrade PR. Update baselines with reasons.
10. **Ship through the beta track first** (internal testing, then staged
    or phased rollout per `../../platforms/`), watching crash and hang
    rates against the pre-upgrade baseline for at least one full cycle.

## Rollback

- Store rollback means halting the rollout and shipping a hotfix binary;
  there is no binary rollback. Keep the previous production build
  artifacts and signing setup ready until the new version's crash rate
  is proven.
- JavaScript rollback is EAS Update territory (see `expo-updates.md`) and
  only works within a runtime version, which is why step 9 records the
  new runtime version explicitly.

## React Native version jumps

React Native major upgrades inside an SDK upgrade follow the same
process with extra care. New Architecture compatibility for every native
module, codegen spec changes, and Hermes version changes can each break
a module that typechecked fine. The device regression pass is where
these surface; do not shorten it.
