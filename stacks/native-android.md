# Stack: Native Android (Kotlin / Jetpack Compose)

Status: **draft**.

Targets below are to be verified on first adoption; label them as such
in the adopting project.

Platform rules: `platforms/android.md`.

Universal budgets: `core/performance-principles.md`.

## Project setup

- Kotlin with the latest stable Android Gradle Plugin and Compose BOM
  versions compatible with the project. Gradle version catalogs
  (`libs.versions.toml`) as the single place dependency versions live.
- Compile SDK at the Play-required level for the release year; target SDK
  per `platforms/android.md`. Warnings as errors in CI where practical.
- Modularize by feature, not by layer sprawl: app module plus feature
  modules with explicit dependencies. Avoid unnecessary abstraction.
- Lazy evaluation: no heavy work in `Application.onCreate`; initialize
  subsystems on first use or after first frame.

## Size

- Release builds: R8 full mode shrinking and optimization, resource
  shrinking (`shrinkResources`), and ABI splits handled by the App Bundle.
  Verify in the APK Analyzer output, not by assuming flags applied.
- Baseline profiles shipped with the release: they cut cold start time on
  real devices measurably, and the profile artifact is part of the release
  build, generated with Macrobenchmark on a reference class device.
- Dependencies: prefer AndroidX and Kotlin stdlib; audit transitive
  dependencies for duplicate or heavyweight libraries. Every added AAR
  states its size impact in the PR (`core/dependency-policy.md`).
- Assets: vector drawables over PNG where possible, WebP for raster,
  density buckets supplied correctly so Play density splits stay small,
  only used font weights.
- Measure with `templates/scripts/size-report.mjs` on the AAB and record
  Play delivery size per `platforms/android.md`.

## Startup and rendering

- Cold start budget per `core/performance-principles.md`: measure with
  Macrobenchmark `StartupTimingMetric`, not stopwatch impressions.
- Compose: keep composables small and stable; hoist state to the screen
  level; avoid reading state in ways that recompose whole subtrees.
  Use `remember` for expensive calculations inside composition only when
  the cost is real, and keep side effects in `LaunchedEffect` with proper
  cleanup (cancel collectors, remove observers).
- Lists: `LazyColumn` and `LazyRow` everywhere data can grow. Stable keys,
  `contentType` for heterogeneous rows, no image decode on the main
  thread (`Coil` or Glide with size overrides matching the view bounds).
- Animations: platform animations and Compose animation APIs animate
  transform and alpha; keep work off the main thread; pause or stop
  animation loops on background.
- Threading: IO and CPU work off the main thread via coroutines with the
  right dispatcher; StrictMode in debug builds to catch violations early.

## State, data, networking

- Architecture: unidirectional data flow (UI state flows down, events flow
  up) with ViewModels holding screen state. StateFlow for observable
  state; no LiveData in new code.
- Persistence: DataStore for preferences, Room (SQLite) for structured
  data with migrations tested before release. Encrypted storage or
  Keystore backed keys for sensitive values (see `core/security.md`).
- Networking: OkHttp or Ktor with caching headers honored, request
  cancellation tied to ViewModel lifecycle, pagination for lists,
  timeouts set explicitly. Follow `core/networking-and-data.md`.

## Quality gates in CI

- `./gradlew lint` with abort on error, unit tests, and Macrobenchmark
  smoke runs on the reference class device or emulator profile matching
  it.
- Detekt or ktlint formatting checks. Dependency audit per
  `tooling/dependency-audit.md` (Gradle dependency insight for conflicts).

## Profiling

- Android Studio CPU and memory profilers, Perfetto traces for frame
  timing and startup, Macrobenchmark for release claims. Heap dumps before
  declaring a leak fixed.

## Release

- Bundle release build signed per `platforms/android.md`; internal track
  first (which also installs your baseline profile), then staged rollout.
  Full gates in `release/release-checklist.md`.
