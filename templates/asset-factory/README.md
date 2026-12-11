# Asset Factory

Deterministic asset generation and validation for mobile projects.
Standards: `../../core/asset-management.md`. Pipeline guide:
`../../tooling/asset-pipeline.md`.

## Adopt

1. Copy this folder to `tools/asset-factory/` in the project. Nothing in
   it ships inside the app.
2. Write or generate a spec (`examples/spec.json` is the shape), generate
   outputs, and commit the manifest (`assets-manifest.json` at project
   root or wherever the team keeps it).
3. Run the validator in CI on every pull request touching assets.

```bash
# Generate (deterministic: same spec, same bytes)
node tools/asset-factory/scripts/generate-assets.mjs specs.json \
  --out src/assets --manifest-out assets-manifest.json

# Validate (exit 1 on violations; --json for CI artifacts)
node tools/asset-factory/scripts/validate-assets.mjs assets-manifest.json --json
node tools/asset-factory/scripts/validate-assets.mjs assets-manifest.json --scan src/assets
```

## Contents

| Path | Purpose |
|---|---|
| `asset-manifest.schema.json` | JSON schema for manifest schemaVersion 1 |
| `scripts/validate-assets.mjs` | Dimensions, formats, sizes, transparency, SVG safety, duplicates, missing files, unused scan |
| `scripts/generate-assets.mjs` | Procedural SVG and PNG generation (solid, gradient, bars, checker, circles) with a minimal built-in PNG encoder |
| `scripts/*.test.mjs` | Node built-in tests: `node --test tools/asset-factory/scripts/` |
| `generators/pillow_asset.py` | Optional Pillow gradient and texture generator |
| `generators/blender_render.py` | Optional scripted Blender render entry point |
| `examples/` | Worked spec, generated outputs, and a passing manifest |

## Rules

- Prefer the deterministic generator for placeholders, test art, icons,
  and simple game shapes. Hand-authored SVG beats generated raster for
  UI icons.
- Every manifest entry records generator name and version, source,
  license, expected dimensions, and a size ceiling. The validator treats
  missing generator or license metadata as warnings; teams can tighten
  by reviewing warnings in CI.
- Regenerate outputs from specs instead of editing them by hand. If an
  output must change, change the spec and commit both.
- Optional AI generation (for example a local ComfyUI workflow) feeds
  source files into this factory; record the workflow, seed, and model
  license in the manifest entry like any other generator.
