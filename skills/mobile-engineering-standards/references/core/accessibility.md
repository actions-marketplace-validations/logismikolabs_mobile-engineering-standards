# Accessibility and Usability

Applies to every platform. Screen reader names: TalkBack on Android,
VoiceOver on iOS.

- Target WCAG 2.2 AA on every surface: directly for web content, and
  through the WCAG2ICT mapping for native screens. The criteria that
  bite hardest in mobile work are text alternatives and accessible
  names, contrast, reflow at 320 CSS px without two-dimensional
  scrolling, resize text to 200%, either-orientation operation,
  alternatives to dragging gestures, redundant-entry avoidance, and a
  consistently located help path.
- Support platform font scaling (Dynamic Type on iOS, font display size on
  Android); layouts must survive large text settings.
- Provide accessibility labels and roles for every interactive element;
  test critical flows with the screen reader before production release.
- Sufficient color contrast (at least 4.5:1 for normal text, 3:1 for
  large text); never use color as the only state indicator.
- Touch targets at least 48dp on Android and 44pt on iOS, above the
  WCAG 24x24 CSS px minimum.
- Responsive layouts across screen sizes and orientations; avoid hardcoded
  dimensions where flexibility is needed. Respect safe areas and display
  cutouts on both platforms.
- Respect reduced-motion preferences; ensure core flows work without
  animation.
- Useful empty states and meaningful, recoverable error messages.
- Avoid unnecessary onboarding; if needed, keep it skippable and short.
