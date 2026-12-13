# Release Acceptance Checklist

Copy into the release PR or notes. All items required unless marked.
Platform items apply to the stores you ship to.

## Gates (all stacks)

- [ ] Typecheck and static analysis: zero errors (`npm run check` or the
      stack equivalent in CI; see `tooling/ci-gates.md`)
- [ ] Lint: zero errors
- [ ] Automated tests passing (unit, integration, critical E2E)
- [ ] Framework doctor checks pass where they exist (Expo Doctor,
      `cap doctor`, `flutter doctor`, Xcode archive validation)
- [ ] Dependency audit reviewed: no unused dependencies, no unapproved additions

## Size and performance

- [ ] Production artifact built (AAB, IPA, or both) and contents analyzed
      (APK Analyzer, bundletool, Xcode size report, or stack size tooling)
- [ ] Sizes recorded with the doctor size gate (`mes size`): artifact
      size, universal artifact where applicable, and store delivery size
      vs baseline; growth over 10% investigated. Budgets per
      `core/performance-principles.md`
- [ ] Cold start under 2.5 s on the reference device (Galaxy A15 class,
      iPhone 12 for iOS), median of cold starts
- [ ] Animation at target frame rate on the reference device; no dropped
      frame regressions in lists or transitions
- [ ] Memory behavior checked under backgrounding and memory pressure

## Device and behavior

- [ ] Tested on physical reference devices, release build
- [ ] Offline and poor-network behavior verified
- [ ] Permission denial paths verified; permissions minimal, justified,
      and purpose strings reviewed (Android runtime permissions, iOS
      Info.plist usage descriptions)
- [ ] Upgrade from previous production version verified; DB migrations OK
- [ ] Deep links and universal links, back or swipe navigation, safe
      areas, edge-to-edge, keyboard insets
- [ ] Accessibility spot-check (labels, font scaling including Dynamic
      Type, contrast, screen reader on critical flows)

## Android items (when shipping Android)

- [ ] Target API level satisfies current Play requirements; Data Safety
      declaration up to date
- [ ] Account deletion: in-app deletion path plus the external web
      deletion resource linked in Play Console (when account creation
      exists)
- [ ] arm64-v8a present; 16 KB page size compatible native libraries
- [ ] Current-target behaviors verified: edge-to-edge without opt-out,
      predictive back, adaptive layouts on large screens, granular
      health permissions where applicable
- [ ] Signing verified; version and versionCode bumped; release notes written

## iOS items (when shipping iOS)

- [ ] Built with the Xcode and SDK combination App Store Connect
      currently requires; age-rating questions answered in App Store
      Connect
- [ ] Signing identity and provisioning correct for the distribution type;
      no certificates or profiles in git
- [ ] Privacy manifest present and aligned with App Store privacy labels;
      third-party SDK manifests checked
- [ ] Required-reason API reasons declared; tracking prompt only if the
      app truly tracks
- [ ] dSYM uploaded and crashes symbolicate in App Store Connect
- [ ] Build number bumped; export compliance answers reviewed; release
      notes written

## Security

- [ ] Zero production secrets embedded; no credentials in git diff
- [ ] Data inventory current (Play Data Safety and App Store labels agree)

## Ship

- [ ] Internal track, TestFlight, or equivalent beta tested before
      production rollout (staged rollout on Play, phased release on the
      App Store)
- [ ] Crash, hang, and startup monitoring in place; rollback or halt path
      documented
- [ ] Rollout halt criteria checked before each stage increase: halt and
      roll back if user-perceived crash rate reaches the Play bad-behavior
      threshold (1.09% overall or 8% on one device model), ANR rate
      reaches 0.47% (8% per model), or crash-free rate drops more than
      0.5 points against the previous release within 24 hours of a stage
      increase
- [ ] Resume staged rollout only after the fix verifies on the internal
      track, increasing one stage at a time
- [ ] Release SLOs met at full rollout (defaults unless the project README
      declares stricter): crash-free sessions at least 99.8%, user
      perceived crash rate under 1.09%, ANR under 0.47%, cold-start p75
      within 10% of the previous release baseline
- [ ] Known critical crashes: **zero**
