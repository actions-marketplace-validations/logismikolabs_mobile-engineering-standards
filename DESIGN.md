---
name: Mobile Engineering Standards
description: "The Instrument Panel: a measured, calm documentation system in panel teal and navy, where budgets, gates, and code read like instrument output."
colors:
  primary: "#0d9488"
  primary-dark: "#0f766e"
  primary-hover: "#115e59"
  primary-bright: "#2dd4bf"
  primary-pale: "#5eead4"
  primary-tint: "#f0fdfa"
  pill-teal-bg: "#ccfbf1"
  panel-navy: "#0b1220"
  ink: "#0f172a"
  surface-dark: "#1e293b"
  border-dark: "#334155"
  hero-end: "#134e4a"
  caution-amber: "#fbbf24"
  pill-amber-bg: "#fef3c7"
  pill-amber-text: "#92400e"
  header-bg: "rgba(11, 18, 32, 0.94)"
  panel-bg: "rgba(30, 41, 59, 0.72)"
  paper: "#ffffff"
  mist: "#f1f5f9"
  cloud: "#e2e8f0"
  line: "#e2e8f0"
  slate: "#475569"
  slate-light: "#94a3b8"
  slate-pale: "#cbd5e1"
typography:
  display:
    fontFamily: "ui-sans-system, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "clamp(2rem, 5vw, 3.4rem)"
    fontWeight: 700
    lineHeight: 1.08
  headline:
    fontFamily: "ui-sans-system, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "clamp(1.7rem, 3.4vw, 2.5rem)"
    fontWeight: 700
    lineHeight: 1.15
  title:
    fontFamily: "ui-sans-system, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.55rem"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "ui-sans-system, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "16.5px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "ui-sans-system, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    letterSpacing: "0.06em"
  code:
    fontFamily: "ui-monospace, 'SF Mono', Consolas, monospace"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  xs: "5px"
  sm: "8px"
  "10": "10px"
  md: "12px"
  base: "14px"
  lg: "18px"
  pill: "999px"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "2.5": "0.625rem"
  "3": "0.75rem"
  "3.5": "0.875rem"
  "4": "1rem"
  "4.5": "1.125rem"
  "5": "1.25rem"
  "5.5": "1.375rem"
  "6": "1.5rem"
  "6.5": "1.625rem"
  "7": "1.75rem"
  "8": "2rem"
  "9": "2.25rem"
  "10": "2.5rem"
  "11": "2.75rem"
  "12": "3rem"
  "14": "3.5rem"
  "16": "4rem"
  "20": "5rem"
components:
  button-primary:
    backgroundColor: "{colors.primary-bright}"
    textColor: "{colors.panel-navy}"
    rounded: "{rounded.pill}"
    padding: "13px 22px"
  button-primary-hover:
    backgroundColor: "{colors.primary-pale}"
    textColor: "{colors.panel-navy}"
    rounded: "{rounded.pill}"
    padding: "13px 22px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.cloud}"
    rounded: "{rounded.pill}"
    padding: "13px 22px"
  button-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "13px 22px"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "13px 22px"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: "22px"
  status-piloted:
    backgroundColor: "{colors.pill-teal-bg}"
    textColor: "{colors.primary-hover}"
    rounded: "{rounded.pill}"
    padding: "3px 9px"
  status-draft:
    backgroundColor: "{colors.pill-amber-bg}"
    textColor: "{colors.pill-amber-text}"
    rounded: "{rounded.pill}"
    padding: "3px 9px"
  search-input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "16px 20px"
---

# Design System: Mobile Engineering Standards

## Overview

**Creative North Star: "The Instrument Panel"**

The system reads like the surface of a well-made instrument: dark panel
surfaces where numbers live, a white reading field where prose lives,
and one signal color that means "measured, passing, go." It is
measured and calm by design. Nothing decorates; every visual element
either carries information (a budget bar, a status pill, a code block)
or gets out of the way of prose. Density is moderate and reading-first:
generous paragraph rhythm, a 72ch measure, and section spacing that
creates groups the eye can scan without effort.

The anti-reference is the generic SaaS documentation template: pale
gradient heroes, stock illustration, and rows of interchangeable icon
cards. This system rejects that surface completely. Color is rationed,
corners are consistent, and the only imagery is the product's own
banner, logo, and measured diagrams.

**Key Characteristics:**

- Paper-white reading field with dark navy panel surfaces for code,
  budgets, hero, header, and footer
- One signal accent (panel teal family) reserved for interaction,
  active states, and passing measurements; amber appears only as the
  caution/draft signal
- Pill buttons, 14px cards and code blocks, 1px borders everywhere
- Flat by default; shadow appears only on hover and on hero media
- System type stack, no webfonts; tabular clarity over personality

## Colors

A rationed palette: teal signals, navy panels, slate text on paper,
amber only for caution.

### Primary

- **Panel Teal** (#0d9488): the primary accent. Links, active
  navigation states, focus rings, and inline code accents in reading
  surfaces. Darker steps (primary-dark #0f766e, primary-hover #115e59)
  carry text on light backgrounds where contrast demands it.
- **Signal Teal** (#2dd4bf): the bright signal color on dark surfaces.
  Primary button fill, budget bar fill, hero accent word, active
  states inside the dark header. Hover lightens to primary-pale
  (#5eead4).
- **Teal Tint** (#f0fdfa, pill #ccfbf1): selected and passing states,
  active sidebar links, search highlights.

### Secondary

- **Caution Amber** (#fbbf24): the only secondary accent, reserved for
  draft status, caution budget bars, and nothing else. Its text
  counterpart on light surfaces is pill-amber-text (#92400e) over
  pill-amber-bg (#fef3c7).

### Neutral

- **Panel Navy** (#0b1220): the code block, footer, and deepest panel
  surface. **Ink** (#0f172a) is body text on paper and the dark button
  fill.
- **Paper** (#ffffff): the reading field and card surface.
- **Mist** (#f1f5f9): subtle fills behind inline code, table headers,
  and hover washes.
- **Slate scale** (#475569 text, #94a3b8 quiet text on dark, #cbd5e1
  pale text on dark): secondary text at every level.
- **Line** (#e2e8f0): the 1px border color on light surfaces;
  border-dark (#334155) on dark panels. Header and budget panel use
  translucent navy fills over the page.

### Named Rules

**The Signal Rule.** Teal appears only where it means something:
interaction, active state, focus, or a passing measurement. If a
surface element is teal, a reader should be able to act on it or trust
its number. Decorative teal does not exist in this system.

**The One Caution Rule.** Amber marks draft and caution states only
(draft pills, the caution budget bar). It never decorates, never
links, and never competes with the signal color.

## Typography

**Display Font:** ui-sans-system stack (system sans)
**Body Font:** ui-sans-system stack (system sans)
**Label/Mono Font:** ui-monospace stack for code and measurements

**Character:** One system sans carries everything from the 3.4rem hero
to 12px uppercase labels; hierarchy comes from size, weight, and
spacing, never from a second family. Monospace is reserved for code,
commands, and the search shortcut hint, where measurement character is
functional.

### Hierarchy

- **Display** (700, clamp 2rem to 3.4rem, line-height 1.08): the
  homepage hero headline only.
- **Headline** (700, clamp 1.7rem to 2.5rem, line-height 1.15): page
  and document titles. Page titles share the same clamp family.
- **Title** (700, 1.55rem prose headings, 1.15rem card headings):
  section structure inside prose and cards.
- **Body** (400, 16.5px prose / 15px UI / 14px compact, line-height
  1.6, max measure 72ch): all reading text.
- **Label** (700, 12px, uppercase, 0.06em to 0.09em tracking): status
  pills, sidebar group headings, search result paths, table headers
  stay sentence case at 14.5px.

### Named Rules

**The One Family Rule.** No webfonts and no second family. If a new
surface needs emphasis, it earns it with size, weight, or spacing
inside the system stack.

## Layout

The container system is three widths: 1180px for the full site,
860px for standalone pages (quick start, search), and a docs shell of
a 270px sticky sidebar plus an article column capped at 780px. Prose
measures at 72ch; intros tighten to 68ch and 64ch. The hero splits
1.05fr/0.95fr and collapses to one column at 920px, as does the docs
shell (sidebar hides behind a mobile menu). Header navigation wraps
and reorders at 640px; the footer grid goes 4 columns, then 2 at
920px, then 1 at 560px. Spacing follows a 4px-based scale (0.25rem
steps) with semantic paddings for cards, buttons, cells, and code;
touch targets hold 44px minimum on coarse pointers. Section rhythm
is generous on top (56px) and tight below, paragraphs at 0.75em,
list items tighter still.

## Elevation & Depth

Flat by default. Surfaces separate by 1px borders and tonal shifts
(paper, mist, deep navy), not by shadow. Shadow is a response to
state, never a resting style: cards gain a soft shadow on hover, and
the single large hero shadow belongs only to the hero banner media.
**The Flat-By-Default Rule.** Resting surfaces carry a border or a
tone shift. If an element needs a shadow to be noticed, fix its
border, tone, or spacing first; shadow stays reserved for hover
feedback and hero media.

### Shadow Vocabulary

- **Card hover** (`0 10px 30px rgb(15 23 42 / 0.08)`): the only card
  shadow, on hover only.
- **Hero media** (`0 24px 60px rgb(0 0 0 / 0.45)`): grounding the
  banner image on the dark hero gradient. No other element uses it.

## Shapes

Gently curved everywhere, consistent by component class: pills (999px)
for buttons, status pills, tags, and the search field; 14px for cards,
code blocks, and budget panels; 12px for doc navigation cards and
mobile menus; 8px for nav links, sidebar summaries, and the copy
button; 5px for inline code chips and keyboard hints. Borders are
always full 1px outlines in the line or border-dark token; there are
no one-sided accent borders except the prose blockquote rule and the
active nav underline, both of which are structural indicators. Budget
bars are 6px pill tracks with pill fills, the system's one data-viz
motif.

## Components

### Buttons

Precise and restrained pills: 13px vertical padding, 22px horizontal,
700 weight at 15px, full pill radius (999px).

- **Primary:** signal teal fill with panel-navy text, used on dark
  surfaces (hero, header GitHub link). Hover lightens the fill one
  step to pale teal.
- **Dark:** ink fill with paper text for light surfaces.
- **Secondary:** paper fill, thin line border, ink text, teal border
  on hover.
- **Ghost:** transparent fill, slate border, cloud text, for dark
  surfaces where a filled button would shout.
- **Grouping:** button pairs always sit in the cta-row flex group
  (12px gap, wraps cleanly), never adjacent in running text.

### Cards and Listings

One bordered-block pattern serves stack cards, budget cards, guide
listings, and search results: paper fill, 1px line border, 14px
radius, 18px to 22px padding. At rest they are flat; hover shifts
the border to signal teal, and linked cards add the soft hover
shadow. Headings are ink at 1.15rem; body text is slate at 14.5px.
Status pills ride inside stack cards: piloted in teal tint, draft in
amber tint, uppercase 12px.

### Code Blocks

The signature component. Deep navy panel, 1px dark border, 14px
radius, monospace at 13.5px with 1.6 line height, and a reserved
46px top row that holds the copy button so it never overlaps code.
Long lines wrap anywhere instead of scrolling sideways; copying
returns the exact text. Markdown-rendered blocks override the
highlighter's inline background and overflow so they match authored
blocks exactly. Comments render in quiet slate; focus outlines on
the copy button use bright teal.

### Budget Strip

A dark translucent panel (navy at 72% over the hero) with a ruled
table: slate row labels, white tabular values right-aligned, and 6px
pill bars whose fills are signal teal, or caution amber for the two
startup/animation rows. Bar widths are classes, never inline styles.

### Inputs and Search

The search field is a full pill (999px radius) with a 2px line border
that turns panel teal on focus, plus a visible 3px focus outline.
The clear button is a small mist pill centered inside the field
row; both hold 44px targets on coarse pointers. Search results reuse
the listing card pattern with an uppercase teal path label and tinted
`mark` highlights.

### Navigation

The header is a sticky translucent navy bar with blur; brand at left,
section links in pale slate that turn paper on hover and bright teal
with a 2px inset underline when current. The GitHub link is a filled
bright pill on wide screens and a compact pill in the wrapped mobile
row. Docs navigation uses a sticky sidebar with uppercase group
summaries and teal-tinted active links; at 920px it collapses to a
bordered mobile menu. Previous/next doc links are bordered cards
pinned to opposite edges.

## Do's and Don'ts

### Do:

- **Do** take every color, size, and spacing value from tokens.css;
  components consume tokens and never carry raw hex or one-off pixels.
- **Do** reserve teal for interaction, active state, focus, and
  passing measurements (The Signal Rule).
- **Do** keep surfaces flat with 1px borders or tone shifts; let
  shadow appear only on card hover and hero media.
- **Do** group button pairs in the cta-row flex wrapper so spacing
  survives wrapping at every width.
- **Do** wrap long code lines and reserve the copy-button header row;
  never let controls overlap code text.
- **Do** keep the measure at or under 72ch and touch targets at 44px
  on coarse pointers.

### Don't:

- **Don't** introduce a new accent hue, gradient text, or decorative
  color washes; the hero's deep tonal gradient is the only gradient
  in the system.
- **Don't** use amber outside draft/caution states (The One Caution
  Rule), or teal for decoration.
- **Don't** add resting shadows, glass panels, or one-sided accent
  borders beyond the blockquote and active-nav indicators.
- **Don't** set inline style attributes for color, spacing, or bar
  widths in markup; extend the token or component class instead.
- **Don't** load webfonts or a second type family; hierarchy comes
  from size, weight, and spacing in the system stack.
- **Don't** build the generic SaaS docs template surface: pale
  gradient hero, stock illustration, interchangeable icon cards.
