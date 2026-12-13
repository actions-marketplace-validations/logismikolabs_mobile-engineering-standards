# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are mobile app engineering teams that ship Android and
iOS apps and need enforceable production standards: shared budgets,
store rules, and quality gates they can run locally and in CI. Coding
agents act on their behalf through the installed skill and the doctor
CLI.

## Product Purpose

Mobile Engineering Standards turns quiet production failures (oversized
downloads, slow cold starts on low-end phones, late store rejections)
into gates with numbers attached. Success means a project declares its
platforms, stack, size tier, and reference devices; pins a standards
version; runs the doctor green in CI; records size baselines per
release; and gates store releases on physical reference devices.

## Positioning

Universal budgets with stated measurement methods, enforced by a
runnable doctor CLI and an installable agent skill. A neighboring
ruleset or template library cannot truthfully copy the combination of
reference-device budgets, honest piloted/draft maturity labels, and
zero-copy distribution through GitHub Releases.

## Operating Context

- Developers run `mes doctor` install-free with `npx` from the pinned
  release tarball, or install the tarball globally for the short
  command. CI pins the same tarball URL, so local and CI results match.
- The agent skill installs to the global agents location
  (`~/.agents/skills/mobile-engineering-standards/`) and reads only
  the platform and stack tracks the project declares.
- Projects record the standards version, profile, and budgets in their
  own README. `size-baseline.json` and `quality-gates.json` are project
  data; standards releases never modify them.
- Reference devices are Galaxy A15 class (Android) and iPhone 12 (iOS).
  Flagship and emulator numbers are labeled as such and never stand in
  for reference-device evidence.

## Capabilities and Constraints

- Documentation website: Astro site in `site/`, synced from repository
  Markdown at build time, deployed to GitHub Pages with search, SEO
  metadata, sitemap, and URL drift checks.
- `mes` CLI (package `@logismikolabs/mes`, current version 0.1.0):
  `doctor`, `size`, `deps`, `assets`, `assets-generate`, `sbom`, and
  `skill install`. Zero runtime dependencies, Node 22 or newer.
- Agent skill: `SKILL.md` workflow (detect stack, read the relevant
  bundled references, run the doctor, fix in priority order, verify by
  rerun) with 33 bundled reference documents and the doctor scripts.
- Distribution is GitHub Releases only (CLI tarball plus packaged skill
  zip). Adoption involves no manual copying of standards files or
  scripts into a project.
- Budgets are engineering targets with named measurement methods, not
  store requirements: under 15 MB simple and under 25 MB medium store
  delivery size, cold start under 2.5 s, 60 FPS target, zero known
  critical crashes.
- Stack tracks: Expo/React Native piloted, Capacitor piloted for size,
  native Android, native iOS, and Flutter draft.
- Writing constraint: no em dash (U+2014) in documentation, enforced
  in CI for Markdown and SVG files.

## Brand Commitments

The name is Mobile Engineering Standards (MES). Voice follows
`docs/BRAND.md`: concise, measurable, deterministic, no hype, no
emoji. Identity assets live in `assets/` (banner, logo, illustrations,
social preview).

## Evidence on Hand

- Expo starter verified end to end in a generated probe app: install,
  typecheck, lint, tests, Expo Doctor, dependency check, and asset
  validation, recorded under `templates/expo-starter/` and the Expo
  stack guides.
- Capacitor pilot record at `stacks/capacitor-pilot.md`: signed AAB and
  APK, on-device install, cold starts, and a bundletool store delivery
  size estimate (18,833,347 bytes) for Universal TV Remote 1.1.8.
- Tooling test suites beside every script (47 tests at last full run)
  and website critique snapshots under `.impeccable/critique/`.
- Absences future work must not fabricate: no iOS pilot evidence, no
  reference-device cold-start evidence for Capacitor, no customer
  testimonials, benchmarks, pricing, or licensing claims.

## Product Principles

1. Every target ships with the measurement method that proves or
   breaks it, on the named reference devices.
2. Maturity labels stay honest: piloted means verified on a shipped
   app; draft means targets awaiting a first pilot.
3. Adoption is install-and-pin: install the skill, run the doctor,
   record the version. No manual copy-paste flow.
4. Documentation states current rules and facts in present tense, in
   one home per fact.
5. Claims stay supportable: unverified items are named with the
   evidence that would settle them.

## Accessibility & Inclusion

The target standard is WCAG 2.2 AA: directly for the website, and
through the WCAG2ICT mapping for native app screens governed by these
standards (see `core/accessibility.md`). The incumbent site provides
visible focus outlines (including on dark surfaces), 44px touch
targets on coarse pointers, reduced-motion handling, and a fixed
light, left-aligned reading theme.
