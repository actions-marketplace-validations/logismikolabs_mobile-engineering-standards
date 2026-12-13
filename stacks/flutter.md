# Stack: Flutter

Status: **draft**.

Targets below are to be verified on first adoption; label them as such
in the adopting project.

Platform rules: `platforms/android.md`, `platforms/ios.md`.

Universal budgets: `core/performance-principles.md`.

## Project setup

- Latest stable Flutter SDK (3.50 line with Dart 3.14 at the time of
  writing), pinned exactly in CI; `flutter analyze` with a strict
  `analysis_options.yaml` (lints treated as errors in CI where practical).
- One state approach per app, chosen for the team size: ValueNotifier or
  Riverpod for most apps, Bloc only when the team already runs it. No
  mixing two state systems.
- Platform channels are a dependency cost: every channel plugin is native
  code on both platforms and states its size impact in the PR
  (`core/dependency-policy.md`).

## Size

- Release builds use tree shaking for icons and fonts by default; keep it
  on and never ship debug or profile builds to stores.
- Analyze before release: `flutter build apk --analyze-size` for the
  Android breakdown (and the Xcode size report for the IPA). Fix the top
  entries: unused assets, oversized images, heavy packages.
- Assets: compress images before adding, declare only used asset folders
  in `pubspec.yaml`, subset fonts to used weights. No base64 assets baked
  into Dart code.
- Android deferred components (`--deferred-components`) can split large
  optional features into on-demand dynamic feature modules; iOS has no
  equivalent, so chunky features stay in the base IPA. Record which
  platform a feature is deferred on.
- Measure delivered size per `platforms/android.md` (Play delivery size)
  and `platforms/ios.md` (App Store download size) with
  `templates/scripts/size-report.mjs`.
- Verify every plugin's native libraries are 16 KB page size compatible
  before release; a single unaligned `.so` holds the whole app out of
  Play submission.

## Rendering and animation

- The UI thread budget is the build budget: keep `build()` methods small,
  const constructors everywhere they apply, and `RepaintBoundary` around
  independently animating regions.
- Lists: `ListView.builder` or slivers for anything that can grow, stable
  keys, item extents where fixed (`itemExtent` or prototype item).
  Never a shrink-wrapped list inside a scroll view for large data.
- Animations: framework animations and `AnimationController`s disposed in
  `dispose()`; animate transform and opacity; stop controllers on
  background via lifecycle observers.
- Impeller is the default renderer on modern Flutter; verify shaders are
  warmed up in release if jank appears on first screen use, and profile
  on the reference devices, not the simulator.

## Startup and memory

- Startup budget per `core/performance-principles.md`: defer plugin and
  service initialization until after the first frame where the API allows
  (`runApp` then deferred async init), no synchronous asset reads before
  first paint.
- Memory: dispose controllers, streams, and focus nodes; avoid retaining
  large lists or images in memory after navigation; use cache width and
  height on `Image` widgets so decoded size matches display size.

## State, data, networking

- Persistence: `shared_preferences` for small settings, a SQLite package
  (drift or sqflite) for structured data with migrations tested before
  release, secure storage plugin backed by Keystore/Keychain for secrets
  (see `core/security.md`). Never secrets in shared_preferences.
- Networking: `http` or Dio with timeouts set, a shared client instance,
  cancellation tokens tied to screen lifetime, pagination for lists.
  Follow `core/networking-and-data.md`.

## Quality gates in CI

- `flutter analyze`, `flutter test`, golden tests only for stable visual
  components, integration tests for critical flows on the reference
  devices or CI device farms.
- Release builds in CI per platform so size analysis runs on the artifact
  that actually ships.

## Profiling

- DevTools timeline and CPU profiler for frame and build costs, memory
  view for retained objects, network inspector for request discipline.
  Android: Perfetto for engine threads. iOS: Instruments for the UIKit
  hosting layer.

## Release

- Android AAB and iOS IPA per the platform files. Flutter signing is
  standard platform signing; keep keystores and certificates in the CI
  secret store, never in the repo. Full gates in
  `release/release-checklist.md`.
