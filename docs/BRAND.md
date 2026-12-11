# Brand Guide

How this project looks and sounds, so contributions stay recognizable.

## Identity

- **Name:** Mobile Engineering Standards
- **Tagline:** *Small. Fast. Shipped.*
- **One-liner:** A production baseline for mobile apps (Android and iOS,
  five supported stacks) that you can measure: download size, startup
  time, frame rate, crashes.
- **Status labels:** stack tracks carry a maturity status (**piloted** or
  **draft**) in their first lines. Draft numbers are targets to verify,
  never measured results; keep the label honest when updating artwork or
  copy that cites a track.
- **Mark:** an "M" drawn as ascending bars (standards + speed) with an amber
  peak dot, on a deep-navy → teal gradient tile (`assets/logo.svg`).

## Voice

Direct, measured, numbers-first. Every claim should be checkable against a
build, a device, or a checklist in this repo. No hype adjectives
("blazing", "revolutionary"), no emoji in docs, no promises the standards
can't keep. Targets are stated as targets; measurements as measurements.

## Colour

| Token | Hex | Use |
|---|---|---|
| Ink | `#0F172A` | Primary dark surface, text on light |
| Deep | `#0B1220` | Banner/social background start |
| Teal | `#2DD4BF` | Accent, highlights, "Standards" in lockups |
| Teal deep | `#0D9488` | Gradients, illustration fills |
| Amber | `#FBBF24` | Peak/emphasis only; use sparingly |
| Slate | `#94A3B8` / `#CBD5E1` | Secondary text on dark |
| Mist | `#CCFBF1` | Illustration disc background |

Rule: teal carries the brand; amber marks the single most important point
in a composition (a needle, a peak, one pill). If everything is amber,
nothing is. Keyboard focus is deep teal (`#0f766e`) on light surfaces and
bright teal (`#2dd4bf`) on dark surfaces, never amber: amber stays a brand
accent, focus stays a state.

## Typography

System sans throughout (`Arial, Helvetica, sans-serif` in SVG assets) so
artwork renders identically everywhere without webfonts. Headlines bold,
sentence case in body copy, letter-spaced uppercase only for the
`ANDROID · IOS · FIVE STACKS` eyebrow.

## Assets

| File | Use |
|---|---|
| `assets/logo.svg` | Repo avatar, docs, presentations |
| `assets/banner.svg` | README header (1200×420) |
| `assets/social-preview.svg` / `.png` | GitHub social preview (1280×640). Re-render PNG from SVG after edits (see below) and upload via repo Settings → Social preview |
| `assets/illustrations/*.svg` | Section artwork: `size`, `speed`, `shield`, `release` |

Illustration style: flat geometric shapes, consistent 108-radius mist disc
behind the subject, one ink object, teal structure, amber accent. Keep new
illustrations in the same palette; no gradients except the brand gradient.

Re-rendering the social PNG (Edge headless):

```bash
msedge --headless=new --disable-gpu --hide-scrollbars \
  --window-size=1280,640 \
  --screenshot=assets/social-preview.png \
  file://$PWD/assets/social-preview.svg
```

## Logo rules

- Keep clear space of at least the amber dot's diameter on all sides.
- Don't recolour the gradient, stretch, rotate, or add effects/shadows.
- On busy backgrounds, place the tile as-is; it carries its own background.
