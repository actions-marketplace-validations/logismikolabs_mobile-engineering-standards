# Android Platform

Store and OS rules for Android. Stack build details live in `stacks/`.

## Distribution and policy

- Distribute through the Android App Bundle (AAB) format only. Play
  generates device artifacts (APK splits by ABI, density, and language)
  from the bundle.
- Target the API level Google Play requires for new submissions and
  updates in the release year. Take the framework default and re-check
  annually; do not hardcode a target API number in standards or project
  docs. The current floor is Android 16 (API 36) for new apps and
  updates submitted from August 31, 2026; the Play target API
  requirement page is the authority at release time.
- Set `minSdkVersion` deliberately from your audience data, then keep it
  under review; every level you add costs testing surface.
- Verify arm64-v8a support in the delivered artifact. Verify every native
  library is compatible with the 16 KB memory page size requirement.
- Maintain the Play Console Data Safety declaration from the inventory in
  `core/security.md`. Re-verify it whenever an SDK changes data behavior.

## Size measurement

Record all three per release (see `core/performance-principles.md`):

1. AAB file size.
2. Universal APK size (built for local and device testing).
3. Play Console delivery (download) size for a reference device
   configuration. The 15 MB and 25 MB budgets apply to this number.

Analyze the bundle with Android Studio APK Analyzer or
`bundletool dump size` before production releases. Investigate growth
over 10% release over release.

## Build hardening

- Release builds: code shrinking and optimization (R8) and resource
  shrinking where the framework build supports them. Verify in the actual
  release output; never assume a flag took effect.
- Strip debug symbols from distributed native libraries where appropriate.
- No development tools or debugging libraries in release variants.
- Signing credentials in the pipeline secret store, never in git. Verify
  signing configuration before each release.

## Runtime requirements

- Request permissions at point of use with rationale; test denial paths.
- Notifications: request `POST_NOTIFICATIONS` in context, after the
  user has seen the value notifications deliver. Core flows keep
  working when notifications are denied.
- Photos and video: use the system photo picker for user-selected
  media; request broad media access only when library-wide access is
  a core function. At the current target level, app-owned photos
  arrive pre-selected under limited access and the user can deselect
  them, so never treat granted media access as stable.
- Exact alarms: `SCHEDULE_EXACT_ALARM` only for core alarm, calendar,
  or timer functions, with the Play declaration filed;
  `USE_EXACT_ALARM` is narrower still and reserved for apps whose core
  function is precise timing. Prefer inexact alarms or WorkManager
  for everything else.
- No unnecessary background or foreground services; declare them with the
  correct type and justification.
- Handle lifecycle events, process recreation, configuration changes, and
  Android back navigation (gesture and button) correctly.
- Test edge-to-edge layout, keyboard insets, display cutouts, and font
  scaling on the reference device. At the current target level the
  edge-to-edge opt-out attribute is disabled on Android 16 devices;
  remove `windowOptOutEdgeToEdgeEnforcement` uses and apply window
  insets in code.
- At the current target level, predictive back animations are on by
  default and the system does not call `onBackPressed` or dispatch
  `KEYCODE_BACK`. Migrate custom back handling to the predictive back
  APIs; a temporary opt-out carries a recorded migration date.
- At the current target level, orientation, resizability, and aspect
  ratio restrictions are ignored on large-screen displays (smallest
  width 600dp and up). Build adaptive layouts, preserve UI state
  across recreation, and test rotation and resizing on tablet and
  foldable-class surfaces; the temporary compatibility opt-out expires
  at the next API level.
- Health data at the current target level uses granular
  `android.permission.health` permissions instead of `BODY_SENSORS`.
  Request the specific data-type permission, and declare the privacy
  policy activity Health Connect requires; without the rationale the
  permission is revoked.
- Local network access (discovery such as mDNS/NSD, casting, LAN
  sockets) moves behind a runtime permission. Guard local-network
  traffic behind the permission flow today and test denial paths, so
  enforcement in a later release finds no implicit-access assumptions.
- For exported components, evaluate the Safer Intents opt-in
  (`enforceIntentFilter`) and clear any "Intent does not match
  component's intent filter" warnings in logcat during testing.
- Cleartext HTTP is off by default in modern Android; keep it off. HTTPS
  only, following `core/security.md`.
- Protect sensitive data in backups with backup rules
  (`allowBackup` and data extraction rules).

## Quality signals after release

Monitor Android vitals in Play Console: crash rate, ANR rate, cold start
time, excessive battery use, and slow rendering. Treat regressions like
size regressions: investigate, fix, and document. Play publishes bad
behavior thresholds (the bottom quartile of the top 1,000 apps): user
perceived crash rate 1.09% overall or 8% on one phone model, user
perceived ANR rate 0.47% overall or 8% per phone model, excessive
battery usage 1%, and excessive partial wake locks 5% of sessions.
Crossing a threshold reduces Play discoverability, so approaching one
is a release blocker, not a monitoring curiosity.

## Release flow

Internal track first, then staged rollout where appropriate. Document the
rollback and hotfix procedure in the project README. Full gate list in
`release/release-checklist.md`.
