# Performance Principles (all platforms, all stacks)

Budgets are universal. Measurement methods differ per platform; each
`platforms/` and `stacks/` file defines how its numbers are produced.

## Universal budgets

| Metric | Target |
|---|---|
| Simple app download size | Under 15 MB |
| Medium app download size | Under 25 MB |
| Cold startup on the reference device | Under 2.5 s |
| Animation | 60 FPS target on the reference device |
| Critical crashes | Zero known |

Reference devices: a Galaxy A15 class Android phone, and an iPhone 12 for
iOS. Games and media heavy apps declare a custom budget in the project
README instead of pretending these fit.

Budget arithmetic note: the tooling compares against 15 and 25 MiB
(15,728,640 and 26,214,400 bytes, matching the `tiersMiB` field in
`quality-gates.json`), while store consoles usually display decimal MB.
Treat the numbers above as the ceiling in the unit the console reports
and pin the exact byte budget in your project config.

## Measurement rules

- Measure real release builds on a physical reference device. Never claim
  targets from development builds, simulators, or emulators.
- Keep four sizes conceptually separate, and never report one as another:
  1. **Raw artifact size:** the `.aab`, `.apk`, or `.ipa` your pipeline
     produced. This is what CI measures directly.
  2. **Universal artifact size:** a single-variant build (for example a
     universal APK) where your process builds one for testing.
  3. **Store delivery size:** what users download (Play delivery
     size from AAB splits; App Store download size after thinning). The
     15 MB and 25 MB budgets apply here, and the number comes from the
     store console, supplied to tooling explicitly.
  4. **Installed size:** on-device footprint after install or updates,
     where measurable on the reference device.
- Baselines are independent per artifact type, platform, and application.
  `templates/scripts/size-report.mjs` stores them in one structured file
  (`size-baseline.json`, schema version 2) keyed by appId, platform, and
  artifactType. Each entry records app version, build number, git SHA,
  build profile, sizes, and measurement timestamp.
  Recording an IPA baseline never overwrites an AAB baseline. Baseline
  updates are explicit (`--baseline`) and auditable in the release PR.
- Track changes between releases. Investigate any increase over 10%, or
  over the project's configured `--threshold`. In CI, run with `--check`
  and `--json` and upload the report as a workflow artifact.
- Cold start: median of several cold starts to first interactive screen,
  on the release build, documented in release notes.
- Frame rate: profile on the reference device during the heaviest core
  interaction (list scroll, navigation transition, gameplay), not on a
  flagship.

## Startup discipline

- Minimize work before the first screen renders; no expensive synchronous
  initialization, no noncritical network on the critical path.
- Defer nonessential services until after first render or first use.
- Lazy load noncritical screens and features; do not initialize every
  feature at boot.
- No artificial splash delays; hide the splash as soon as the first screen
  is usable.
- Fonts: only the weights actually used, loaded efficiently.

## Memory discipline

- Release large objects when no longer needed; do not retain screen data
  indefinitely.
- Clean up subscriptions, timers, listeners, and media resources on
  unmount or background.
- Test under memory pressure: background and foreground cycles, process
  death and recreation, low memory kills.

## Dependency cost rule

Every dependency carries a size and runtime cost. Native-heavy libraries
must state their binary impact in the PR (see `dependency-policy.md`).
A simple app budget generally cannot absorb a rendering engine or a full
UI kit; adding one is a deliberate tier decision, recorded in the project
README.

## Quality gates

Gates fall into three kinds. Projects declare numeric thresholds in
their own config (start from `templates/quality-gates.json`); universal
numbers stay limited to the budgets above and the zero-error rules.

| Kind | Meaning | Examples |
|---|---|---|
| Hard blocking | Build or merge fails. No override without changing the declared budget in the same PR. | Typecheck or lint errors; critical or high dependency vulnerabilities; artifact growth over threshold; store delivery size over the declared tier budget; known critical crashes |
| Warning | Reported in CI and release notes; a human acknowledges it. | Growth between half the threshold and the threshold; medium vulnerabilities; missing installed-size measurement |
| Human review | A reviewer confirms with evidence, then merges. | New native dependency; new permission or background mode; baseline update; draft-track budget deviation |

App specific exceptions belong in the project README next to the
declared budget, with a reason and a review date. An exception without
a date is permanent drift by another name.

## Maturity labels

Stack tracks carry a status: **piloted** (budgets verified on a real
project) or **draft** (targets stated, verification pending first
adoption). Draft numbers are goals to confirm, never measured results.
