# Asset Pipeline Tooling

The factory lives in `templates/asset-factory/`. Copy it to
`tools/asset-factory/` (or keep it at the repo root tools area) in an
adopting project. Nothing in it ships inside the mobile app.

## Commands

```bash
# Validate the project asset manifest (exit 1 on violations, --json for CI)
node tools/asset-factory/scripts/validate-assets.mjs assets-manifest.json --json

# Also flag asset files on disk that the manifest does not register
node tools/asset-factory/scripts/validate-assets.mjs assets-manifest.json --scan src/assets --strict-unused

# Generate deterministic placeholder and procedural assets from a spec
node tools/asset-factory/scripts/generate-assets.mjs specs.json --out src/assets --manifest-out assets-manifest.json
```

## Manifest shape

```json
{
  "schemaVersion": 1,
  "assets": [
    {
      "id": "icon-home",
      "file": "src/assets/icons/home.svg",
      "category": "ui-icon",
      "generator": { "name": "hand-authored", "version": "1", "source": "specs/home.icon.json" },
      "license": "Project original, MIT",
      "maxBytes": 20000,
      "expected": { "width": 24, "height": 24 },
      "transparent": true
    }
  ]
}
```

Full schema: `templates/asset-factory/asset-manifest.schema.json`.
A worked example ships at `templates/asset-factory/examples/assets-manifest.json`
pointing at the sample spec in that folder.

## Generator options by asset type

| Need | Tool | When |
|---|---|---|
| Vector icons and illustrations | Hand-authored SVG plus SVGO | Default for UI icons |
| Procedural placeholders, test art, simple shapes | `generate-assets.mjs` (this factory) | Deterministic, reviewable, zero dependencies |
| Raster resize, conversion, atlases | Sharp (Node) | Batch derivation of sizes and WebP variants |
| Rich raster generation | Python Pillow (`generators/pillow_asset.py`) | Gradients, textures, charts-as-images |
| 3D-derived sprites and icons | Blender Python (`generators/blender_render.py`) | Scripted renders with fixed camera and lighting |
| Concept and illustration exploration | Local ComfyUI (optional) | Human-directed; output enters the factory as a source file with license recorded |

Rules that apply to all of them: record generator name, version, and
source in the manifest; pin tool versions in the project; regenerate
rather than hand-edit outputs.

## Validation coverage

The validator checks, without external dependencies:

- Manifest parses and matches schemaVersion 1 shape; ids unique.
- Every referenced file exists; extensions are in the allowed set.
- File size against `maxBytes` when declared.
- Dimensions against `expected` for PNG, JPEG, WebP, GIF, SVG
  (viewBox or attributes), and AVIF (`ispe` box) where parseable.
- Transparency expectation for PNG and WebP where parseable.
- SVG safety: no script elements, event handler attributes, external
  references, or foreign objects; relative references from SVG resolve.
- Duplicate asset content (SHA-256) across different files.
- With `--scan`: files under the scanned folders that no manifest entry
  references (warnings, or failures with `--strict-unused`).

Exit codes: 0 clean, 1 violations, 2 usage error, 3 manifest IO or
parse error. `--json` emits the full report for CI artifacts.

## CI integration

Run validation on every pull request touching asset folders, and run the
size gate on the final artifact as usual (`size-report.mjs`). Asset
violations are hard gates when the manifest sets maxima; dimension and
format mismatches are hard failures. Unused asset warnings become hard
failures once a project adopts `--strict-unused`.
