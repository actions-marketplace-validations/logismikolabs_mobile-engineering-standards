---
name: mobile-engineering-standards
description: "Audit, build, and release mobile apps against the Mobile Engineering Standards (MES): small store-delivered size (15 MB simple / 25 MB medium budgets), fast cold start on reference devices (Galaxy A15 class, iPhone 12), dependency policy, secrets and permission audits, asset pipeline, and store release gates for Expo/React Native, Capacitor, native Android, native iOS, and Flutter on Android and iOS. Use this skill whenever the user asks to audit or doctor a mobile app, check why an app is too big or failing store review, pick a mobile stack, plan an Expo SDK upgrade or EAS Update, evaluate a new dependency or native module, prepare a Play/App Store release, scan for committed secrets or excess permissions, record size baselines, or asks whether an app meets production standards, even if they never mention MES by name."
compatibility: Node 22+ for the bundled doctor scripts. No network needed for local checks. Expo Doctor and native builds need the host project's own tooling.
---

# Mobile Engineering Standards

Apply this repository's production standards to a mobile app: detect its
platform and stack, read only the references that branch needs, run the
bundled doctor scan, then fix findings in priority order and prove the
fixes with reruns. Report evidence, never vibes: every claim names the
command that produced it or the file it is read from.

## Step 1: Detect platform and stack

Inspect the project root, do not guess:

| Signal in project | Stack |
|---|---|
| `app.config.ts`/`app.json` with `expo`, `eas.json`, or `expo-router` dependency | Expo / React Native |
| `capacitor.config.*` with `@capacitor/*` dependencies | Capacitor |
| `android/build.gradle*` + Kotlin sources, no Expo/Capacitor config | Native Android |
| `*.xcodeproj`/`Package.swift`/Swift sources, no Expo/Capacitor config | Native iOS |
| `pubspec.yaml` | Flutter |

Platforms come from native folders (`android/`, `ios/`) and store targets
in config. State both in your first summary line (for example:
"Capacitor app, Android+iOS"). If signals conflict (for example Expo with a
handwritten `ios/` from CNG), the framework config wins; generated native
folders do not make it a native app.

## Step 2: Read the references for your branch

Read in this order, and only what the branch needs. References mirror the
standards repository layout under `references/`:

1. Always: `references/core/performance-principles.md` (budgets, gates,
   maturity labels), then `references/core/glossary.md` for canonical terms
   (write "store delivery size", "raw artifact", "reference device",
   "Piloted/Draft" exactly as defined there).
2. Platform: `references/platforms/android.md` and/or
   `references/platforms/ios.md` for shipped stores.
3. Stack: the one matching file in `references/stacks/`. For Expo work on
   size, performance, assets, upgrades, EAS Update, offline/storage, or
   games, follow the deep guides in `references/stacks/expo/` named by the
   overview; do not load all eight by default.
4. Task branches:
   - New dependency or native module: `references/core/dependency-policy.md`
     plus `references/tooling/dependency-audit.md`.
   - Secrets, permissions, data collection: `references/core/security.md`
     plus the platform file (privacy manifest and purpose strings on iOS,
     Data Safety and backup rules on Android).
   - Assets, icons, sprites, fonts, audio: `references/core/asset-management.md`
     then `references/tooling/asset-pipeline.md`.
   - Release: `references/release/release-checklist.md` plus platform file.

One fact lives in one home. When a rule matters to the project, link or
cite that home instead of restating a variant; summaries may gloss in one
line but must not introduce a second number.

## Step 3: Run the doctor scan

Bundled scripts live in this skill's `scripts/` folder and run anywhere
Node 22+ runs. Run the scan only against a real project directory. For
advisory questions with no project yet (stack choice, planning), skip the
scan, say the app is not measurable yet, and name the evidence a pilot
would produce instead of scanning an empty folder. From the app root
(substitute the skill folder path):

```bash
node <skill-dir>/scripts/mes-check.mjs --dir . --json
# with a built artifact to size-gate (thresholds from quality-gates.json when present):
node <skill-dir>/scripts/mes-check.mjs --dir . --artifact path/to/app.aab --store-size-bytes 18833347 --json
# with the project's own checks and the Expo doctor when installed:
node <skill-dir>/scripts/mes-check.mjs --dir . --project-check
```

What the scan covers: quality-gates config, dependency policy (lockfile,
floating/local production specs), asset manifest validation when present,
artifact size against per-type baselines, committed-secret pattern scan,
Android permission inventory (sensitive permissions warn by name) and iOS
usage descriptions, and Expo Doctor when installed. Skipped checks mean
the input does not exist yet; report them as skipped, never as passed.

Never print a found secret's value. Report file, line area, and pattern
name only.

## Step 4: Fix in priority order

1. **Secrets and store blockers first.** Remove committed credentials
   (rotate the credential; deleting the line does not remove it from history),
   trim permissions to the justified minimum, fix signing/privacy/target
   API blockers from the platform file.
2. **Dependency policy.** Remove floating specs and duplicates, commit
   the lockfile, record purpose and native size impact for anything new.
   Prefer existing project capabilities over new packages.
3. **Size.** Distinguish raw artifact, universal artifact, store delivery
   size, and installed size; never present raw AAB/IPA size as delivery
   size. Record or compare baselines with `mes-check --artifact` (or
   `scripts/size-report.mjs` directly), investigate growth over the
   configured threshold, and attack the measured top contributors first
   (device-tree analysis: DEX/native libs, assets, JS bundle).
4. **Startup and rendering.** Apply the stack file's rules (entry graph,
   lazy features, list virtualization, no per-frame React state). Measure
   on the reference device class before claiming budget compliance;
   flagship or emulator numbers are labeled as such.
5. **Assets.** Route new art through the asset factory rules: manifest
   entry with generator, source, license, dimensions, and size ceiling;
   validate before commit.

Keep changes minimal and reversible. Preserve the host project's
conventions, scripts, and folder layout unless a standard directly
conflicts, in which case name the conflict in your report.

## Step 5: Verify by rerunning

- Rerun `mes doctor` after fixes; findings should move failed → passed or
  carry an explicit accepted exception in the project README.
- Run the host project's own checks the same way CI does (its `check`
  script, Expo Doctor, builds). Never claim a test, build, or doctor run
  passed unless you executed it in this session and saw exit 0.
- For size changes, rerun the gate with the new artifact and report the
  delta against the baseline, not just the new size.

## Step 6: Report

Use this shape every time:

```markdown
# MES scan: <app> (<platforms>, <stack>, status <piloted|draft> track)

## Verdict
<one line: ship-ready / fix-first list / not measurable yet, and why>

## Findings
| Severity | Check | Evidence (file/command) | Fix applied or recommended |
|---|---|---|---|

## Size
- Artifact: <path> raw <bytes> | store delivery <bytes or estimate + method>
- Baseline delta: <percent vs threshold> | tier: simple/medium/custom budget

## Verification run
- mes doctor: <exit code, run checks>
- Project checks: <exact commands and results, or not run + why>

## Dependencies and risks
- Added/removed: <list with purpose and size impact>
- Native modules: <list>
- Outstanding: <unverified items, accepted exceptions with review dates>
```

## Guardrails

- Budgets are engineering targets to measure, not store requirements.
  Quote them with their measurement method and device.
- Draft tracks' numbers are targets awaiting a first pilot. Never present
  draft-track figures as measured results for the user's app unless you
  measured that app in this session.
- Do not change budgets, baselines, or gate thresholds silently. A budget
  change is a declared decision with a reason, recorded where the app
  declares its tier.
- Do not accept Store Connect / Play Console actions, signing changes,
  or EAS Update publishes on the user's behalf without explicit
  confirmation in the conversation.
- If required inputs are missing (no lockfile, no artifact, no manifest,
  no reference device), say exactly what evidence is missing and what
  command or device would produce it.
