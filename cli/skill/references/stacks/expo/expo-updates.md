# EAS Update (Over-the-Air JavaScript Updates)

EAS Update delivers new JavaScript bundles and assets to installed apps
without a store release. Used correctly it is the fastest safe fix path
you have. Used casually it ships crashes to every user at once.

## Runtime version is the compatibility contract

- Every native binary has a **runtime version**. An update is offered
  only to installs whose runtime version matches the update's runtime
  policy exactly.
- The runtime version must change whenever anything native changes: Expo
  SDK version, React Native version, any native module added, removed,
  or upgraded, or any native config change (permissions, plugins,
  `app.config.ts` native fields).
- With the `runtimeVersion` policy set to `appVersion` or a fingerprint
  based policy in `eas.json`, Expo derives this for you. Whichever policy
  the project chooses, audit it once per release: open a preview build,
  trigger an update check, and confirm updates built for another runtime
  are rejected.

**Never deliver a JavaScript update that is incompatible with the
installed native runtime.** Symptoms range from silent feature breakage
to instant crashes on launch, and the update channel will happily keep
offering the bad bundle until rollback.

## Channels and branches

- Channels map to audiences: `production`, `preview`, `development`.
  Production installs listen to the production channel only.
- Branches (git based in EAS) map to workstreams: `main` for trunk
  fixes, release branches for staged work. A branch publishes to its
  channel; merging fast to production is a configuration decision, not
  an accident.
- Every studio or CI publish names its channel and branch explicitly.
  Publishing from a developer machine to production without the release
  branch check is how unreviewed code reaches users.

## Rollback

- Rollback republishes the previous update on the same channel and
  runtime version, or clears the channel update so installs fall back to
  the embedded bundle. Test the rollback path once per project before
  the first production incident needs it.
- Rollback cannot fix native crashes, corrupted on-device data, or
  updates already applied by users in a broken session state. Data
  migrations shipped in JavaScript still need the same care as database
  migrations in a binary release.

## What updates cannot change

- Native code, new native modules, permissions, icons, splash assets
  shipped in the binary, and anything in the store listing.
- Store policy still applies: updates must not change the app's purpose
  or bypass store review for new native behavior. Fixing a bug in
  existing JavaScript features is the intended use.

## Production safeguards

1. Publish to `preview` first; smoke test on both reference devices
   with real accounts and the offline queue.
2. Promote to production by republishing (or re-pointing) the tested
   update, never by publishing untested code straight to production.
3. Watch crash reporting for the first hours after publish; keep the
   rollback command in the release notes before publishing.
4. Record each production publish in the release log: runtime version,
   git commit, channel, and rollback target.
5. Size: updates download JavaScript and assets over the air, so the
   update bundle is part of the installed-size story. Keep update
   payloads lean (see `app-size.md`); a 20 MB update is a store release
   wearing a disguise.
