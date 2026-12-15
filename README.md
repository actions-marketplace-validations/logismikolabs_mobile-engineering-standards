<p align="center">
  <img src="assets/banner.svg" alt="Mobile Engineering Standards. Small. Fast. Shipped." width="100%">
</p>

<p align="center">
  <a href="https://github.com/logismikolabs/mobile-engineering-standards/actions/workflows/check.yml"><img src="https://github.com/logismikolabs/mobile-engineering-standards/actions/workflows/check.yml/badge.svg" alt="check status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/logismikolabs/mobile-engineering-standards" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Platform-Android_%7C_iOS-3DDC84" alt="Platform: Android and iOS">
  <img src="https://img.shields.io/badge/Stacks-Expo_%7C_Capacitor_%7C_Native_%7C_Flutter-4630EB?logo=expo&amp;logoColor=white" alt="Stacks: Expo, Capacitor, native, Flutter">
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-2DD4BF" alt="PRs welcome"></a>
  <a href="https://github.com/marketplace/actions/mobile-engineering-standards-doctor"><img src="https://img.shields.io/badge/GitHub_Marketplace-2DD4BF?style=for-the-badge&amp;logo=github&amp;logoColor=0B1220" alt="GitHub Marketplace listing"></a>
  <a href="https://logismikolabs.github.io/"><img src="https://img.shields.io/badge/by-Logismiko_Labs-0B1220?logo=github&logoColor=2DD4BF" alt="by Logismiko Labs"></a>
</p>

<p align="center">
  <a href="https://logismikolabs.github.io/mobile-engineering-standards/"><img src="https://img.shields.io/badge/Documentation-0D9488?style=for-the-badge" alt="Documentation"></a>
  <a href="#quickstart"><img src="https://img.shields.io/badge/Adopt_the_standards-0F766E?style=for-the-badge" alt="Adopt the standards"></a>
  <a href="#budgets"><img src="https://img.shields.io/badge/See_the_budgets-334155?style=for-the-badge" alt="See the budgets"></a>
  <a href="https://github.com/logismikolabs/mobile-engineering-standards/issues/new?template=standard_proposal.md"><img src="https://img.shields.io/badge/Pilot_a_draft_track-334155?style=for-the-badge" alt="Pilot a draft track"></a>
</p>

**Mobile apps fail quietly before the first screen.**
A 40 MB download on a metered data plan. A 6 second cold start on a
two-year-old phone. A store rejection in week three because signing, the privacy manifest, or the target API is left to
the last day.

Mobile Engineering Standards turns those failures into gates you check
early, with numbers. One universal budget table. One ruleset per platform
(Android, iOS). One track per stack (Expo/React Native, Capacitor,
native Android, native iOS, Flutter). Every target ships with the
measurement method that proves or breaks it.

Install the agent skill, run the doctor once, pin the version, wire
one check command. The standards are in force the same afternoon, with
nothing copied into your project.

<table>
  <tr>
    <td align="center"><img src="assets/illustrations/size.svg" alt="Small download size" width="320"><br><b>Size you can verify</b><br>Artifact size and store delivery size recorded every release: AAB splits on Play, thinned download size on the App Store. Growth over 10% fails CI until someone explains it.</td>
    <td align="center"><img src="assets/illustrations/speed.svg" alt="Startup and frame rate" width="320"><br><b>Fast on the phones people own</b><br>Cold start under 2.5 seconds and a 60 FPS target, measured on a Galaxy A15 class phone and an iPhone 12. Your flagship measurements stay in your notes.</td>
  </tr>
  <tr>
    <td align="center"><img src="assets/illustrations/shield.svg" alt="Security and privacy" width="320"><br><b>Secure and private by construction</b><br>Secrets live in Keychain, Keystore, or SecureStore. Permissions carry purpose strings. One data inventory feeds Play Data Safety and the App Store privacy labels.</td>
    <td align="center"><img src="assets/illustrations/release.svg" alt="Release checklist" width="320"><br><b>Releases with gates</b><br>Analyze, test, size report, physical device check, beta track, staged or phased rollout. In that order, every release.</td>
  </tr>
</table>

## Budgets

One table for every platform and stack. The full rules, measurement
methods, and reference devices live in
[`core/performance-principles.md`](core/performance-principles.md).

| Metric | Target |
|---|---|
| Simple app, store delivery size | **Under 15 MB** |
| Medium app, store delivery size | **Under 25 MB** |
| Cold start, reference device | **Under 2.5 s** |
| Animation on the heaviest core screen | **60 FPS** |
| Critical crashes at release | **Zero known** |
| Typecheck, analysis, and lint errors | **Zero** |

Delivery size means the number stores show users: Play delivery size
from AAB splits on Android, App Store download size after thinning on
iOS. Games and media heavy apps declare a custom budget in the project
README. A declared exception ages better than silent drift.

## Choose your track

Each stack track states a maturity status. **Piloted** means budgets
are verified on a real shipped project. **Draft** means the targets
are written and waiting for a first pilot to confirm them. Draft tracks
say so in their first lines; treat their numbers as goals to verify.

| Stack | Status | Ships to | Reference devices | Track |
|---|---|---|---|---|
| Expo / React Native | Piloted | Android, iOS | Galaxy A15 class, iPhone 12 | [`stacks/expo-react-native.md`](stacks/expo-react-native.md) |
| Capacitor | Piloted (size) | Android, iOS | Galaxy A15 class, iPhone 12 | [`stacks/capacitor.md`](stacks/capacitor.md) |
| Native Android (Kotlin) | Draft | Android | Galaxy A15 class | [`stacks/native-android.md`](stacks/native-android.md) |
| Native iOS (Swift) | Draft | iOS | iPhone 12 | [`stacks/native-ios.md`](stacks/native-ios.md) |
| Flutter | Draft | Android, iOS | Galaxy A15 class, iPhone 12 | [`stacks/flutter.md`](stacks/flutter.md) |

Platform rules sit under the stacks: [`platforms/android.md`](platforms/android.md)
for Play policy, AAB, target API, and Android vitals; [`platforms/ios.md`](platforms/ios.md)
for signing and provisioning, the privacy manifest, review rules,
TestFlight, and phased release.

## Pick the right stack

Choose in this order: stores you must ship to, skills you can hire and
retain, code you already own, then framework preference. The framework
decision is the last one on the list because teams switch frameworks
more easily than they switch hiring pools.

Answer five questions first:

1. **Which stores in year one?** Android only, iOS only, or both on a
   fixed date? A single store deadline often decides the track alone.
2. **Which language can the team maintain for two years?** TypeScript,
   Kotlin, Swift, or Dart. Staffing beats fashion here; the best stack
   is the one your next hire can debug at 2 a.m.
3. **What code already exists?** A production web app, a React Native
   codebase, or nothing. Existing assets are the cheapest head start
   you will ever get, and throwing them away needs a reason.
4. **What shape is the app?** Forms, lists, and content behave very
   differently under each track than custom drawing, games, or deep
   platform features such as widgets, background work, Bluetooth, and
   health integrations.
5. **Whose interface language wins?** Platform-native look and feel on
   each store, or one identical design on both? Both are valid. They
   point at different tracks.

### Scenario guide

| Your situation | Start with | Why | Watch out for |
|---|---|---|---|
| TypeScript team, both stores, standard business or content app | Expo / React Native | Native rendering, over-the-air JavaScript updates, mature tooling, and a piloted track in this repo (Capacitor is piloted for size) | Native heavy features mean native modules; budget their size and maintenance |
| Production web app already exists and the store presence is the goal | Capacitor | The web bundle ships as-is inside a native shell, so the team ships code it already knows | The web bundle is the size budget, and WebView performance differs per platform; test on reference devices |
| Android only, Kotlin skills in house, platform-deep features | Native Android | Direct access to every OS API, baseline profiles for startup, and the smallest possible runtime overhead | You own the whole platform surface, including every Android version quirk |
| iOS only, Swift skills in house, Apple experience is the product | Native iOS | SwiftUI, first access to new OS capabilities, and the shipping experience App Store review expects | Signing, provisioning, and review discipline become core skills, per [`platforms/ios.md`](platforms/ios.md) |
| One codebase, both stores, identical custom UI matters most, team willing to learn Dart | Flutter | One Dart codebase renders its own UI consistently on both platforms, with its own size analysis tooling | Platform features arrive through plugins or channels, each with its own maintenance record to vet |
| Game with custom rendering or real 3D | A game engine first, then this repo's core and platform rules | Rendering requirements pick the engine; the store, signing, size, and release gates still apply unchanged | Do not force a UI framework to do engine work because the team knows it |

### Break a tie with a spike

When two tracks still look equal, build the hardest screen in both
within one week. Use the same content, then measure the three numbers
this repo cares about on the reference devices: artifact size, cold
start to that screen, and scroll or interaction smoothness. Keep the
spike code; the losing prototype still documents why the winner won.

Record the decision and its reason in the project README profile from
the quickstart below. Switching stacks later usually means rewriting
the UI layer, while the core and platform rules in this repo carry
over. Choose for the team and codebase you have, and let the spike
settle the rest.

## Quickstart

No cloning, no file copying: install the skill, run the doctor, pin
the version in your README. Everything below uses the current release
tarball (v0.1.0) directly with `npx`.

### 1. Install the agent skill (for agent-driven adoption)

```bash
npx --package=https://github.com/logismikolabs/mobile-engineering-standards/releases/download/v0.1.0/logismikolabs-mes-0.1.0.tgz mes skill install
```

This installs `~/.agents/skills/mobile-engineering-standards/`, the
global agents location compatible agents read. Restart or reload your
agent afterwards; it then detects your stack, reads the relevant
standards track, runs the bundled doctor scan, and fixes findings in
priority order. Skip this step if you only run the CLI yourself.

### 2. Declare your project profile

One block in your project README, including the standards version you
pin (the release tag whose doctor and skill you run):

```markdown
Standards: mobile-engineering-standards v0.1.0
Platforms: Android, iOS
Stack: Capacitor (piloted for size, baselines recorded 2026-XX-XX)
Size tier: simple (under 15 MB delivery)
Reference devices: Galaxy A15, iPhone 12
Build pipeline: EAS Build / local Gradle / Xcode (pick one, record it)
Crash reporting: Play vitals + MetricKit
```

### 3. Run the doctor

```bash
npx --package=https://github.com/logismikolabs/mobile-engineering-standards/releases/download/v0.1.0/logismikolabs-mes-0.1.0.tgz mes doctor --dir . --json
```

One scan covers configuration, dependency policy, assets, the size
gate, committed secrets, Android permissions and iOS usage
descriptions, and Expo Doctor when installed, with the exit codes in
[`tooling/reference.md`](tooling/reference.md). If your project carries
a `quality-gates.json`, the doctor reads its growth threshold and store
delivery ceiling from there; the shape lives in
`templates/quality-gates.json` in the standards repo. Add your stack
check command alongside it, per [`tooling/ci-gates.md`](tooling/ci-gates.md)
(`npm run check` for Expo and Capacitor, `./gradlew lint test` for
native Android, `xcodebuild test` for native iOS, `flutter analyze`
and `flutter test` for Flutter).

### 4. Record the first baseline

```bash
npx --package=https://github.com/logismikolabs/mobile-engineering-standards/releases/download/v0.1.0/logismikolabs-mes-0.1.0.tgz mes size path/to/app.aab --baseline   # .aab, .apk, or .ipa
```

Sample output:

```text
app.aab [default|android|android-aab]
  raw artifact size:        12.40 MB (13002342 bytes)
  baseline recorded for default|android|android-aab. Commit size-baseline.json with the release PR explaining any increase.
```

From then on, `--check` fails the build when an artifact grows over
10% against the committed baseline. The fix conversation happens in
the pull request, with the APK Analyzer, bundletool, or Xcode size
report open.

### 5. Pin the doctor in CI

Run the same `mes doctor` command in your pull request workflow,
pinned to the release tarball URL you recorded in step 2, so local and
CI results match. Green checks plus a committed `size-baseline.json`
mean the standards are in force. When you adopt a newer standards
release, bump the pinned URL and the recorded version in the same pull
request and rerun the scan; `size-baseline.json` and any
`quality-gates.json` in your project are yours and are never touched by
a standards update.

Reference implementations for the surrounding wiring (EAS profiles,
strict tsconfig, per-stack check workflows, the iOS privacy manifest)
live under `templates/<your-stack>/` in the standards repo: read the
one for your stack and mirror its gates in your own project files.
None of that copying is needed to use the doctor or the skill.

#### Or use the GitHub Action

Listed on the [GitHub Marketplace](https://github.com/marketplace/actions/mobile-engineering-standards-doctor).

The doctor also runs as the Mobile Engineering Standards Doctor
composite GitHub Action defined by [`action.yml`](action.yml) in this
repo, so a workflow needs no tarball URL, no global install, and no
shell wiring of your own:

```yaml
- uses: logismikolabs/mobile-engineering-standards@v1
  with:
    dir: .
    # artifact: artifacts/app.aab        # size-check a release artifact
    # store-size-bytes: "14200000"       # store delivery size gate
    # skip: deps,size                    # skip individual checks
```

The action runs the same bundled `mes doctor` checks (config,
dependency policy, assets, size, committed secrets, permissions, build
flags, Expo Doctor when installed), writes a per-check table to the job
summary, and exposes two outputs: `exit-code` (0 pass, 1 a check failed,
2 usage, 3 IO or parse error) and `json-report` (path to the
machine-readable report on the runner, for upload as a workflow
artifact). By default the step fails when a check fails; set
`fail-step: "false"` to report only. Pin the action by major tag
(`@v1`, the Marketplace release line) or by fixed version (`@v1.0.0`),
the same way you pin the doctor tarball above, so local and CI runs
stay identical.

## How a release is gated

```mermaid
flowchart LR
    PR[Pull request] --> CHECK["Stack check<br/>analyze · lint · tests · doctor"]
    CHECK --> SIZE["Size report<br/>vs baseline, over 10% fails"]
    SIZE --> DEVICE["Physical devices<br/>reference Android + iOS"]
    DEVICE --> BETA["Beta track<br/>internal / TestFlight"]
    BETA --> ROLLOUT["Staged or phased rollout<br/>crashes · hangs · cold start"]
```

The copy-paste version is [`release/release-checklist.md`](release/release-checklist.md),
with separate Android and iOS sections at the end.

Two workflow shapes keep this cheap and safe
([`tooling/ci-gates.md`](tooling/ci-gates.md)): pull request validation
runs lockfile install, typecheck, lint, tests, doctor checks,
dependency policy validation, and asset validation with read-only
permissions and no signing credentials. Production artifact validation
runs only from release branches, tags, or manual dispatch inside a
protected environment. It builds the AAB (and the IPA on a macOS runner
when iOS is configured), gates size per artifact type, and uploads
JSON reports. Every third-party action in the templates is pinned to a
reviewed commit SHA.

## Tooling you can run today

Every tool below runs through the `mes` CLI (release tarball via
`npx`, or installed globally from the tarball), so nothing is copied
into your project. The script sources live in
[`templates/scripts/`](templates/README.md) and the asset factory in
[`templates/asset-factory/`](templates/asset-factory/README.md); the CLI
bundles byte-identical copies and runs the same on Windows, macOS, and
Linux CI.

| Tool | Command | What it proves |
|---|---|---|
| Size baselines | `mes size app.aab --check --strict --json` | Per-artifact growth against independent baselines (AAB, APK, IPA, JS bundle, asset bundle), budgets, exit codes 0 to 3; `--analyze` lists the largest entries inside the artifact |
| Standards doctor (CLI) | `npx --package=https://github.com/logismikolabs/mobile-engineering-standards/releases/download/v0.1.0/logismikolabs-mes-0.1.0.tgz mes doctor` or `mes doctor` after install | One scan over config, dependencies, secrets, permissions, assets, and artifact size |
| Agent skill install | `npx --package=https://github.com/logismikolabs/mobile-engineering-standards/releases/download/v0.1.0/logismikolabs-mes-0.1.0.tgz mes skill install` | Installs the bundled agent skill to the global agents location (`~/.agents/skills/mobile-engineering-standards/`) |
| Agent skill (packaged zip) | `mobile-engineering-standards.skill` on the GitHub release | The same skill in one zip, for harnesses with a skill import feature |
| Dependency policy | `mes deps` | Lockfile committed, no floating or local production specs |
| SBOM | `mes sbom --lockfile package-lock.json --out sbom.cdx.json` | CycloneDX inventory with licenses and hashes ([`tooling/sbom.md`](tooling/sbom.md)) |
| Data Safety draft | `mes datasafety --json` | Suggested Play Data Safety and privacy-label data types derived from the permissions and usage descriptions the project declares, with unmapped items listed for manual classification |
| Asset validator | `mes assets assets-manifest.json --scan src/assets` | Dimensions, formats, sizes, SVG safety, duplicates, unregistered files |
| Asset generator | `mes assets-generate spec.json --out src/assets` | Deterministic SVG and PNG outputs with recorded provenance |

Every script ships with Node built-in tests (`node --test`) covering the
failure modes that matter: missing and corrupt baselines, growth over
threshold, platform mismatch, unsafe SVGs, and duplicate content.

## Asset pipeline

Treat assets as code. The standard in
[`core/asset-management.md`](core/asset-management.md) covers icons,
splash screens, game sprites and atlases, fonts, audio, and store
graphics. Deterministic local generation (hand-authored SVG, the factory
generator, Pillow, scripted Blender) is the default; optional local AI
generation feeds source files into the same manifest with provenance
recorded. The pipeline guide is [`tooling/asset-pipeline.md`](tooling/asset-pipeline.md).

## Expo starter

[`templates/expo-starter/`](templates/expo-starter/README.md) is a
working starting point. It includes Expo Router routes with a root error
boundary, strict TypeScript, structured logging with secret redaction,
and centralized networking with cancellation and idempotent retries. It
also ships SecureStore and SQLite examples, shared loading, error, and
empty states, Jest tests, EAS profiles, and the CI workflows above. The
adoption sequence in its README creates a fresh Expo app, applies the
starter, re-pins versions with `expo install`, and records the first
size baselines. No state library, UI kit, or animation library ships by
default.

## Standards map

| Topic | Core | Android | iOS | Stack file |
|---|---|---|---|---|
| Budgets and measurement rules | Yes | Delivery size from splits | Download size after thinning | Artifact tooling per stack |
| Startup and memory discipline | Yes | Vitals and Macrobenchmark | MetricKit and Instruments | Profiler per stack |
| Rendering and animation | Principles | Compose and Views notes | SwiftUI notes | Full rules per stack |
| Security and privacy | Yes | Data Safety, backup rules | Privacy manifest, labels, Keychain | Secure storage per stack |
| Accessibility | Yes | TalkBack specifics | VoiceOver and Dynamic Type | Component guidance per stack |
| Testing | Yes | Espresso and Compose tests | XCTest and XCUITest | Jest, Maestro, integration tests |
| Store policy and signing | Gate list | Play target API, AAB | Provisioning, review, phased release | Build pipeline per stack |
| CI gates | Yes | Gradle workflow template | macOS workflow template | Check command per stack |

## The five principles

1. **Measure on real devices.** Release builds, a Galaxy A15 class
   phone, an iPhone 12, delivered size numbers, every release.
2. **Every dependency earns its place.** Documented purpose plus
   binary size impact in the pull request, or the dependency stays out.
   Native heavy libraries, plugins, and SDKs need explicit justification
   against the budget.
3. **Fast where it hurts.** Startup path, lists, and animation get the
   profiling budget first. Memoization and micro-optimization follow
   evidence.
4. **Secure and private by construction.** Secrets in platform secure
   storage, minimal permissions and data, one inventory behind both
   store declarations.
5. **Smallest maintainable app.** Accessibility, reliability, and future
   maintenance outrank a few hundred KB saved today.

## FAQ

<details>
<summary>Is this official Expo, Apple, or Google guidance?</summary>

No. Platform files summarize current store policy and link the rules
that matter at release time; the budgets and gates are this project's
own engineering targets. Check the linked store policies before each
release, because both stores revise requirements yearly.
</details>

<details>
<summary>Does adopting this mean switching stacks?</summary>

No. Pick the track for the stack you already ship. The core rules and
platform files apply unchanged; the stack file governs framework
choices, rendering, and build tooling.
</details>

<details>
<summary>What do the draft tracks need?</summary>

A first real project. Adopt one, record baseline sizes and cold start
times on the reference devices, and open a
[standard proposal](https://github.com/logismikolabs/mobile-engineering-standards/issues/new?template=standard_proposal.md)
with the measurements. Verified numbers replace draft targets track by
track.
</details>

<details>
<summary>Can I ship iOS without a Mac?</summary>

Yes. Managed build services such as EAS Build and Codemagic provide
macOS builders, and Fastlane Match handles signing from a private
repository. The iOS platform file covers the signing pieces you still
own: certificates, provisioning, privacy manifest, and dSYM checks.
</details>

<details>
<summary>Does this replace our linter and formatter setup?</summary>

No. These standards sit above tooling. Lint and analysis rules stay in
your project config; the release gates in this repo decide which
checks block a merge and what evidence a release needs.
</details>

## Who this is for

Solo builders and small teams shipping apps on Android and iOS who want
release quality decided by measurements instead of memory. If your app
runs on a two-year-old phone with a metered data plan, this repo is
written for that user.

## Pilot a draft track

Capacitor, native Android, native iOS, and Flutter tracks are written
and waiting for their first measured project. Adopt one, record the
baselines, and bring the numbers back through a
[standard proposal](https://github.com/logismikolabs/mobile-engineering-standards/issues/new?template=standard_proposal.md).
Pilots move a track from draft to piloted, with the evidence attached.

<details>
<summary>Full repo map</summary>

```text
mobile-engineering-standards/
├── AGENTS.md                  # condensed core ruleset plus platform/stack selector
├── core/                      # budgets · dependency policy · security · accessibility · glossary
│                              # testing · networking and data · assets · architecture
├── platforms/                 # android.md · ios.md
├── stacks/                    # expo-react-native · capacitor · native-android
│                              # native-ios · flutter · expo/ (deep guides)
├── release/                   # shared gates and acceptance checklist
├── tooling/                   # CI gates · dependency audit · SBOM · asset pipeline · reference
├── templates/                 # scripts · per-stack workflows · asset factory · expo starter
├── assets/                    # logo · banner · illustrations
└── docs/BRAND.md              # identity, palette, voice, maturity labels
```

The `performance/`, `architecture/`, `quality/`, and
`release/android-release.md` paths hold one-line redirects to the
current locations in the map above.

</details>

## Website

The documentation site lives at
<https://logismikolabs.github.io/mobile-engineering-standards/>.
It is built with Astro from the same Markdown standards in this
repository (synced at build time by `site/scripts/sync-docs.mjs`) and
deployed to GitHub Pages by `.github/workflows/pages.yml`. To build it
locally, run `npm ci && npm run build` inside `site/`.

## Contributing

Rules change when measurements or store policies do. Bring data, keep
`AGENTS.md` condensed, and keep templates copy-paste true, following
[CONTRIBUTING.md](CONTRIBUTING.md). Security issues travel through
[private reporting](SECURITY.md). Participation follows our
[Code of Conduct](CODE_OF_CONDUCT.md). Brand assets and writing voice
live in [`docs/BRAND.md`](docs/BRAND.md).

<p align="center">
  <img src="assets/logo.svg" alt="Mobile Engineering Standards logo" width="72">
  <br>
  <b>Small. Fast. Shipped.</b>
  <br>
  <a href="https://logismikolabs.github.io/mobile-engineering-standards/">Documentation</a> · <a href="LICENSE">MIT License</a> · <a href="#quickstart">Adopt the standards</a> · <a href="https://github.com/logismikolabs/mobile-engineering-standards/issues/new?template=standard_proposal.md">Pilot a draft track</a>
</p>

---

<p align="center">
  <a href="https://logismikolabs.github.io/">
    <img src="assets/logismikolabs.jpg" alt="Logismiko Labs: Measured tools for shipping software." width="560">
  </a>
</p>
<p align="center">
  Built and maintained by <a href="https://github.com/logismikolabs"><strong>Logismiko Labs</strong></a> · <a href="mailto:logismikolabs@gmail.com">logismikolabs@gmail.com</a>
</p>
