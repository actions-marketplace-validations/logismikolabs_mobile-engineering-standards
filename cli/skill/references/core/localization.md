# Localization

Applies to every platform and stack. A localized app is not a translated
app: strings, formats, layouts, and assets all change per locale, and
the budget for that work is mostly layout discipline.

## Strings

- Extract every user-facing string to the platform resource system
  (Android strings.xml, iOS String Catalogs, framework i18n modules).
  No concatenated sentence fragments, ever: word order differs per
  language, so interpolation points are whole sentences with named
  placeholders.
- Plurals, gender, and ordinal forms use the platform plural APIs
  (Android `<plurals>`, iOS String Catalog variations, ICU MessageFormat
  in JS), never hand-rolled `if (count === 1)` branches. English has
  two plural forms; Arabic has six, and conditional code written for
  English breaks silently elsewhere.
- Translators get context: every string carries a comment saying where
  it appears, what the placeholders mean, and any length constraint.
  A string without context is translated without information.
- Keys are semantic (`cart.empty.title`), never positional or
  English-sentence keys that break when copy changes.

## Verification gates

- Pseudo-localization runs in CI before translations exist: expand
  strings by roughly 40%, mirror brackets, and accent characters. Any
  layout that clips or overlaps under pseudo-localization fails review
  before a translator is paid to fill it.
- Missing, empty, or untranslated keys fail the build in release
  variants. Fallback behavior (default locale shown) is a deliberate
  product decision, recorded, never an accident of a missing file.
- Screenshot tests run in the longest supported locale (usually
  German, roughly 30% longer than English) and in a right-to-left
  locale (Arabic or Hebrew) on the reference devices.

## Layout and formats

- Use logical layout properties (start/end, leading/trailing) instead
  of left/right everywhere: Android margins and padding, iOS leading
  and trailing anchors, CSS logical properties in web layers. Icons
  that imply direction (back, forward, next) flip in RTL; icons that
  imply real-world objects (clock, phone) do not.
- Dates, times, numbers, currencies, and units format through locale
  APIs (platform formatters, ICU), never string concatenation or
  hardcoded separators. Font coverage follows the script: CJK, Arabic,
  and Devanagari text need fonts with shaping and glyph coverage for
  those scripts, verified on device, with fallback chains declared.
- Images with text baked in do not localize. Keep such assets as code
  (text over art) or produce per-locale variants through the asset
  factory with the locale recorded in the manifest entry.
- Growing text is the normal case: containers size to content,
  navigation labels truncate gracefully, and fixed-height rows are a
  defect. Test at 200% font scale in the longest locale; the
  accessibility rules in `accessibility.md` and these rules fail
  together or pass together.
