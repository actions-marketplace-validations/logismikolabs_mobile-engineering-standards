# Stack: Native iOS (Swift / SwiftUI)

Status: **draft**.

Targets below are to be verified on first adoption; label them as such
in the adopting project.

Platform rules: `platforms/ios.md`.

Universal budgets: `core/performance-principles.md`.

## Project setup

- Swift with strict concurrency checking on; treat sendable violations and
  data race warnings as build errors in CI where practical.
- SwiftUI first for new UI; UIKit interop only where SwiftUI has a real
  gap. One navigation model per app (`NavigationStack` based), no mixed
  legacy hierarchies without a migration plan.
- Xcode workspace discipline: schemes named for what they build
  (Debug, Release, TestFlight), build settings shared through xcconfig
  files instead of per target drift.
- SwiftLint and SwiftFormat in CI. No force unwraps, force casts, or
  `try!` in production paths without a recorded reason.

## Size

- The IPA is not the budget; App Store download size after thinning is
  (see `platforms/ios.md`). Read the Xcode organizer size report for
  every release candidate and fix the top contributors.
- Asset catalog discipline: correct scale variants, compressed images,
  no unused asset sets. On-demand resources for large optional content
  (levels, media packs) instead of shipping everything.
- Static linking and dead code stripping on by default; audit third party
  frameworks for duplicate symbols and unused slices. Every added binary
  framework states its size impact in the PR
  (`core/dependency-policy.md`).
- Swift Package Manager preferred for dependencies; vendored binaries
  only with a recorded justification.
- Measure with `templates/scripts/size-report.mjs` on the IPA and record
  App Store download and installed sizes per `platforms/ios.md`.

## Startup and rendering

- Cold start budget per `core/performance-principles.md`: measure with
  MetricKit MXAppLaunchMetric in production and Instruments App Launch
  template in development. Lazy load heavy subsystems after first render;
  no synchronous disk or network work in `App.init` or first scene build.
- SwiftUI: keep view bodies cheap and declarative; hoist state to the
  model layer; avoid observable objects with broad invalidation (prefer
  fine-grained observation with the `@Observable` macro on modern SDKs).
  Heavy work belongs in value calculations cached by the model, not in
  `body`.
- Lists: `List` and `LazyVStack` for data that can grow; stable identity
  (`Identifiable`), no disk or network calls inside cell or row builders.
- Animations: system animations and SwiftUI animation on transform and
  opacity; respect `accessibilityReduceMotion`; pause loops on background.
- Threading: actors for shared mutable state, async/await with structured
  cancellation tied to task lifetime. No blocking the main actor.

## State, data, networking

- State: observable model objects at feature level; value types flowing
  down the view tree. Persisted state through `async` storage APIs off
  the main actor.
- Persistence: SwiftData or Core Data (SQLite underneath) with lightweight
  or explicit migrations tested before release; `UserDefaults` only for
  small non-sensitive preferences; Keychain for secrets (see
  `core/security.md`), with accessibility levels chosen deliberately.
- Networking: `URLSession` with async APIs, explicit timeouts, cache
  policies set per request type, cancellation tied to task lifetime.
  Follow `core/networking-and-data.md`.

## Quality gates in CI

- `xcodebuild test` on a simulator destination matching the deployment
  target range, SwiftLint, and unit plus UI tests (XCUITest keep to
  critical flows; they are slow and flaky when overused).
- Build the archive in CI (macOS runner or EAS/Codemagic) so signing and
  export problems surface before release day; upload dSYMs automatically.

## Profiling

- Instruments: Time Profiler (CPU), Allocations and Leaks (memory),
  Hangs and Animation Hitches templates for the 60 FPS budget, File
  Activity for disk on startup. os_signpost around measured sections in
  debug builds only.

## Release

- Archive, validate, and upload to App Store Connect per
  `platforms/ios.md`; TestFlight cohort first, then phased release.
  Full gates in `release/release-checklist.md`.
