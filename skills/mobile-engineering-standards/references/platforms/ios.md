# iOS Platform

Store and OS rules for iOS. Stack build details live in `stacks/`.

## Distribution and policy

- Ship through App Store Connect: TestFlight first, then phased release
  (a 7 day staged rollout Apple controls) or manual release. Production
  review typically takes days; schedule releases accordingly and never
  promise a launch date tied to approval.
- Build for the current iOS SDK and set the deployment target from device
  adoption data you can cite (App Store Connect analytics), not from a
  hardcoded version in this document. Apple drops old OS support on its
  own schedule; review the minimum iOS version yearly. Uploads must use
  the Xcode and SDK combination App Store Connect currently requires
  (Xcode 26 with the iOS 26 SDK, required since April 28, 2026) and
  must target iOS 13 or later (required since
  September 9, 2026). Check Apple's Upcoming Requirements page at
  release time; the floor moves on Apple's schedule, not the app's.
- The delivered artifact is an IPA. Apple applies app thinning (device
  specific assets, code thinning, on-demand resources) at delivery, so
  record three sizes per release, mirroring Android:
  1. The IPA produced by your pipeline.
  2. The App Store download size from App Store Connect (what users see).
  3. The installed size on the reference device (iPhone 12), which for
     media heavy apps differs from download size.
  The 15 MB and 25 MB budgets apply to download size.
- Reduce IPA size with asset catalog compression, right-sized images,
  no unused ×3 assets when conditional delivery covers the device, and
  on-demand resources for large optional content. Analyze with the Xcode
  organizer size report and App Store Connect build details.

## Signing and provisioning (read before first release)

- Identifiers: one App ID per app (bundle identifier), capabilities and
  entitlements kept minimal and reviewed like Android permissions.
- Certificates: Apple Distribution certificate per team, held in the
  pipeline secret store or a signing manager (Fastlane Match on a private
  repo is a proven option). Never commit certificates, provisioning
  profiles, or private keys to git.
- Provisioning profiles are generated per build type (development, ad hoc,
  app store). Automatic signing in Xcode is fine for solo work; CI needs
  explicit, reproducible signing setup.
- Every release build uploads its dSYM so crashes symbolicate. Confirm
  dSYM upload in App Store Connect after the first production build
  (managed build services such as EAS Build and Codemagic handle this;
  verify anyway).

## Privacy obligations

- Privacy manifest (`PrivacyInfo.xcprivacy`) in the app target, declaring
  collected data types and tracking, aligned with the inventory in
  `core/security.md` and the App Store privacy labels. Apple also requires
  privacy manifests from widely used third-party SDKs; check every SDK's
  manifest exists before adding it, and count its size too.
- Required reason APIs: use the approved reasons when calling file,
  user defaults, system boot time, disk space, or active keyboard APIs.
  Prefer APIs that do not need a declared reason where one exists.
- App Tracking Transparency: request tracking only if the app actually
  tracks across apps or websites, in context, after value is delivered.
  No tracking means no prompt.
- Export compliance: answer the encryption questions honestly. Apps using
  only exempt encryption (HTTPS, standard ciphers) still complete the annual
  documentation step in App Store Connect.
- Age ratings: keep responses to Apple's current age-rating questions
  complete in App Store Connect. Unanswered questions interrupt update
  submissions.

## Review traps that commonly delay approval

- Minimum functionality: a thin web wrapper or a single button app risks
  rejection. Every screen needs real utility on device.
- Payments: digital goods purchases use Apple IAP rules; physical goods
  and services never do. Getting this backwards is the most common
  finance rejection.
- Account creation requires account deletion inside the app.
- Offering third-party sign-in (Google, Facebook, and similar)
  requires offering Sign in with Apple as well.
- Placeholder content, dead links, and demo data in review builds.
- Background modes declared without justification (audio, location, fetch)
  are questioned; declare only what the app demonstrably uses.

## Runtime requirements

- App Transport Security on. HTTPS only, following `core/security.md`.
- Permission purpose strings in `Info.plist` are user facing copy. Write
  them for the moment of the prompt, test every denial path, and never
  pre-prompt with the system dialog.
- Keychain for secrets (see `core/security.md`); UserDefaults is plain
  storage. Exclude sensitive files from iCloud backup where applicable.
- Handle scene lifecycle, background and foreground transitions, memory
  pressure warnings, and process termination. Save state so a killed app
  restores without data loss.
- Support Dynamic Type, VoiceOver, safe areas, and split view or landscape
  where the app claims to support them (see `core/accessibility.md`).
- Standard components adopt the Liquid Glass appearance when built
  with the iOS 26 SDK. Keep custom chrome on standard
  components and materials where possible, preserve text contrast
  over scrolling content behind translucent surfaces, and test every
  screen's appearance at the current target before release.

## Quality signals after release

- MetricKit for hang rate, launch time, and disk writes on real devices.
- App Store Connect crash reports (confirm dSYMs uploaded first).
- TestFlight feedback and beta crashes before every production submit.

## Release flow

TestFlight external testing or internal track equivalent first, crash free
beta cohort, then phased release. Keep the previous production build
identified so a bad phased release can be halted and replaced quickly.
Full gate list in `release/release-checklist.md`.
