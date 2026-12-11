# Accessibility and Usability

Applies to every platform. Screen reader names: TalkBack on Android,
VoiceOver on iOS.

- Support platform font scaling (Dynamic Type on iOS, font display size on
  Android); layouts must survive large text settings.
- Provide accessibility labels and roles for every interactive element;
  test critical flows with the screen reader before production release.
- Sufficient colour contrast; never use colour as the only state indicator.
- Touch targets at least 48dp on Android and 44pt on iOS.
- Responsive layouts across screen sizes and orientations; avoid hardcoded
  dimensions where flexibility is needed. Respect safe areas and display
  cutouts on both platforms.
- Respect reduced-motion preferences; ensure core flows work without
  animation.
- Useful empty states and meaningful, recoverable error messages.
- Avoid unnecessary onboarding; if needed, keep it skippable and short.
