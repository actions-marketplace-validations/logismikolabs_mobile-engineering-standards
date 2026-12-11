# Asset Management Standard

Assets are code: they ship in every install, they are reviewed like code,
and they need reproducible generation. This standard applies to every
stack; stack files add format wiring (Expo in `stacks/expo/asset-management.md`).

## Categories

| Category | Typical formats | Notes |
|---|---|---|
| App icon | PNG source per platform sizes | Generated at every required size from one source; never hand-exported |
| Adaptive icon | PNG foreground/background layers | Foreground safe zone respected; background is a color or simple art |
| Splash screen | Vector or sized raster | Only what the splash config needs; full-screen photos are a size decision |
| Onboarding illustration | SVG or WebP | Right-sized to its slot; decoration never blocks first interaction |
| UI icons | SVG preferred | Themed by components, not baked colors where tinting is needed |
| Game objects | Sprite sheets, atlases, WebP/PNG | Cells in atlases, not hundreds of loose files |
| Game backgrounds | Sized raster per screen class | One 4K image for all devices fails the size budget |
| Sprite sheets and atlases | PNG/WebP atlas + frame metadata | Manifest records sheet dimensions and cell layout |
| Particle textures | Small repeating PNG/WebP | Tiny and reused; effects stay cheap at runtime |
| Audio effects | Compressed (AAC, Opus, MP3 by platform) | Short, loudness-normalized, decoded on demand |
| Fonts | Subsetted TTF/OTF/WOFF2 | Only used weights and glyphs; variable fonts when smaller |
| Store listing graphics | PNG at store-required sizes | Live outside the app bundle; still generated and archived |
| Screenshots | PNG from devices | Captured on reference devices, redacted, versioned per release |

## Generation

- Prefer deterministic local generation: hand-authored SVG, procedural
  raster scripts (the asset factory in `templates/asset-factory/`, Python
  Pillow, Sharp), and scripted Blender renders for 3D-derived art.
- AI generation (for example a locally hosted ComfyUI workflow) is an
  optional source for concept and illustration work. Deterministic
  sources stay preferred for routine UI and game assets because they
  regenerate byte-identically in review. AI output entering the bundle
  still needs a recorded source, license respecting the model terms, and
  human art direction review.
- Generation tooling never becomes a production app dependency. Factory
  scripts live in the repo (or a tools folder excluded from the bundle),
  not in the shipped application.

## Reproducibility record

Every generated asset carries a manifest entry with:

- Source specification (the spec, scene, or prompt-plus-seed record)
- Generator name and version
- Source file path
- Output formats produced
- Dimensions per output
- File size per output
- Licensing information
- Generation timestamp

The manifest schema and validator live in `templates/asset-factory/`
(`asset-manifest.schema.json`, `scripts/validate-assets.mjs`). An asset
with no manifest entry does not ship.

## Optimization rules

- SVG: strip editor metadata, minify with SVGO settings recorded in the
  factory config, inline only what theming requires, no embedded raster
  images in SVG UI icons.
- Raster: PNG optimization for line art and transparency-critical art,
  WebP for photographic content where every target platform decodes it
  well, AVIF only where the full pipeline (generation, bundling, device
  decode) is verified on reference hardware.
- Dimensions: generate at the largest size actually displayed, and let
  store delivery splits or bundlers produce smaller renditions. A 4K
  background on a 512 MB RAM phone costs memory before it costs storage.
- Transparency: keep alpha channels honest. Flatten where transparency is
  unused (smaller files, faster decode); keep alpha only where pixels
  actually blend.
- Atlases: pack sprites into sheets with documented cell geometry;
  padding to prevent bleeding at mip levels.
- Audio: compress effects, trim silence, normalize loudness, loop points
  recorded for ambient sounds.
- Fonts: subset to used glyphs and weights; subsetting is part of the
  factory pipeline, recorded per font.
- Duplicates and unused assets are validator findings (see
  `tooling/asset-pipeline.md`), resolved before release.

## Validation

CI runs the factory validator on the project manifest. It checks formats
allowed, dimensions as declared, and sizes under recorded maxima. It also
verifies SVG content safety (no scripts, handlers, or external
references), confirms referenced files are present, rejects duplicate
content, and where scannable flags unregistered asset files in asset
folders. Details and commands: `tooling/asset-pipeline.md`.
