# Glossary

Canonical terms for this repository. Each term is spelled and used in this
one sense everywhere. Where a platform uses its own proper name (for
example Apple's "download size" in App Store Connect), the glossary maps
it to the canonical term rather than adopting the synonym.

## Sizes

**Artifact**
: The build output for one platform and format: an AAB, APK, IPA,
JavaScript bundle, or asset bundle. The generic word for any of them.

**Raw artifact size**
: The size in bytes of the artifact file your pipeline produced. This is
what CI measures directly. It is never the store delivery size.

**Universal artifact**
: A single-variant build (for example a universal APK) built for testing,
where your process produces one. Not a distribution format.

**Store delivery size**
: What users download from the store: Play delivery size generated from
AAB splits on Android, and App Store download size after thinning on
iOS. Budgets (15 MB simple, 25 MB medium) apply to this number. It is
measured in the store consoles and supplied to tooling explicitly.

**Installed size**
: Space the installed app occupies on a device after install and updates,
where measurable on the reference device.

## Baselines and budgets

**Artifact baseline**
: The recorded size entry for one (application, platform, artifact type)
key in `size-baseline.json`. Baselines for different artifact types are
independent and never overwrite each other.

**Budget**
: A declared numeric ceiling or target for one metric. Universal budgets
live in `performance-principles.md`; per-app budgets are declared in the
project quality gates file.

**Tier**
: The declared size class of an app: simple, medium, or a custom budget
recorded in the project README with a reason.

## Gates

**Gate**
: A measurable check that decides whether work may merge or release.
Kinds: hard blocking (fails the build), warning (reported, human
acknowledges), and human review (a reviewer confirms with evidence).
See `performance-principles.md` for the gate table.

**Check**
: One executable validation step (typecheck, lint, test, doctor, size
report). A stack check command composes checks; gates are the rules
applied to their results.

## Devices and platforms

**Reference device**
: The physical device budgets are measured on: a Galaxy A15 class phone
for Android and an iPhone 12 for iOS. Results from other hardware do not
substitute.

**Platform**
: Android or iOS, including its store (Google Play, Apple App Store) and
operating system rules. See `platforms/`.

**Stack**
: A framework track the app is built with: Expo/React Native, Capacitor,
native Android, native iOS, or Flutter. See `stacks/`.

**Stack track**
: The standards document for one stack, including its maturity status.

**Piloted**
: Maturity status meaning budgets were verified on a real shipped
project. Expo/React Native holds this status from the original baseline
work. Capacitor holds it for size budgets from the Universal TV Remote
pilot (`stacks/capacitor-pilot.md`); reference-device cold start
verification there is still pending.

**Draft**
: Maturity status meaning targets are written and waiting for a first
pilot. Draft numbers are goals to confirm, never measured results.

## Releases

**Beta track**
: The pre-production distribution channel where a release candidate is
tested before rollout: Play internal testing on Android, TestFlight on
iOS.

**Staged rollout**
: Android's gradual release percentage in Google Play Console.

**Phased release**
: The App Store's automatic 7-day staged rollout controlled by Apple.

**Runtime version**
: The compatibility contract between a native binary and EAS Updates
delivered to it. An update is offered only to installs whose runtime
version matches exactly. See `stacks/expo/expo-updates.md`.
