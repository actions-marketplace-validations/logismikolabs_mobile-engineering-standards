# Contributing

Thanks for improving the platform. This repo is documentation, templates,
and dependency-free tooling; contributions should keep it that way:
concise, measurable, deterministic, and copy-paste ready.

## Ground rules

- **Every claim must be checkable.** If a change asserts a performance or
  size rule, it should be verifiable from a release build or a device.
  Targets are labeled as targets.
- **Keep `AGENTS.md` condensed.** Agents read it directly and other
  projects may summarize it in their own agent instructions; detail
  belongs in the linked topic docs.
- **No manual copy-paste adoption flow.** User-facing docs (`README.md`,
  website quick start, `tooling/`) must route users through the CLI
  (`npx` release tarball) and the installed skill, never through copying
  standards files or scripts into their project. Scripts ship with
  tests beside them; run the suites below before submitting.
- **Branding:** follow `docs/BRAND.md` (palette, voice, logo rules).
- Plain Markdown, relative links between docs, no emoji, no hype.

## Making a change

1. Fork and branch from `main`.
2. Make the change; run the checks below.
3. Open a PR describing what changed and why, for rule changes, cite the
   measurement or policy that motivates them.

## Checks

```bash
node --test templates/scripts/size-report.test.mjs \
         templates/scripts/check-dependencies.test.mjs \
         templates/scripts/sbom.test.mjs \
         templates/scripts/mes-check.test.mjs \
         templates/scripts/data-safety-draft.test.mjs \
         templates/asset-factory/scripts/asset-factory.test.mjs \
         cli/test/cli.test.mjs
bash .github/scripts/smoke-test.sh
node .github/scripts/check-links.mjs
node templates/asset-factory/scripts/validate-assets.mjs templates/asset-factory/examples/assets-manifest.json
node templates/expo-starter/scripts/validate-assets.mjs templates/expo-starter/assets-manifest.json
```

CI (`.github/workflows/check.yml`) runs the same checks on every PR.

## Keeping bundled copies in sync

The doctor scripts and standards docs ship in several places that must
stay byte-identical to their sources (CI diffs them):

- `templates/scripts/` and `templates/asset-factory/scripts/` are the
  sources for the copies in `cli/scripts/`,
  `skills/mobile-engineering-standards/scripts/`, and
  `templates/expo-starter/scripts/`.
- `core/`, `platforms/`, `stacks/`, `tooling/`, and `release/` are the
  sources for `skills/mobile-engineering-standards/references/` and
  `cli/skill/references/`; `skills/mobile-engineering-standards/SKILL.md`
  is the source for `cli/skill/SKILL.md`.

Edit the source, then sync its content into the bundled copies (this
is repo-internal maintenance, not a user adoption step).

## Releasing

Releases ship through GitHub Releases. To cut one:

1. Bump the version in `cli/package.json` and every documented release
   URL (`cli/README.md`, `README.md`, `tooling/reference.md`,
   `tooling/ci-gates.md`, `site/src/pages/index.astro`,
   `site/src/pages/quickstart.astro`).
2. Pack the CLI tarball (`npm pack` inside `cli/`) and package the skill
   zip from `skills/mobile-engineering-standards/`.
3. Commit, push `main`, tag `v<version>`, and create the GitHub release
   with both assets attached.
4. Verify from the published release: `npx --package=<tarball URL> mes
   --version` and `mes skill install` into a temporary home.

## Scope

In scope: standards content, templates, tooling scripts, docs and branding
that help teams adopt the baseline. Out of scope: app-specific code,
vendor endorsements, and rules that can't be measured.
