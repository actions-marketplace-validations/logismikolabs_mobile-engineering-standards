# Expo Performance

Budgets: `../../core/performance-principles.md`. This file covers where
time goes in an Expo app and how to measure it on low-end Android and
iPhone 12 class hardware.

## Startup anatomy

Cold start has four segments; measure them separately before optimizing:

1. **Process and runtime:** native process creation, React Native and
   Hermes initialization.
2. **Bundle load:** JavaScript evaluation up to the first render. Large
   entry bundles and top-level imports dominate here.
3. **First interactive screen:** data fetching, storage reads, and
   component tree cost before the user can act. This is the user-visible
   number the 2.5 s budget applies to.
4. **Warm start:** returning from background with the process alive.
   Warm starts should be near-instant; long warm starts mean background
   work or state rebuilds are leaking into resume.

Rules: keep the entry import graph small, defer feature initialization
past first render, no synchronous storage or network before first paint,
no artificial splash delays.

## Thread discipline

- **JS thread:** long tasks block touches and animations driven from JS.
  Break up heavy computation, move it off the critical path, and profile
  with the Hermes sampling profiler and React DevTools.
- **UI thread:** layout, shadow, and native view work. Deep view trees,
  overdraw, and layout-thrashing animations show up here. Profile with
  Android Studio CPU profiler and Perfetto on Android; Xcode Instruments
  (Time Profiler, Animation Hitches) on iOS.
- Native driven animations keep interaction on the UI thread even when
  the JS thread is busy; that is the default for gestures and transitions.

## React rendering

- Keep components small, state local, and props stable where profiling
  proves it matters. Memoize deliberately, not everywhere.
- Avoid defining components inside render functions, storing derivable
  state, and passing freshly created objects or functions into memoized
  children on every render.
- Effects clean up subscriptions and timers. State updates after unmount
  are bugs, and they cost battery and crash budget.

## Lists

- FlatList (or FlashList when profiling proves the built-in list is the
  bottleneck) with stable keys, tuned `initialNumToRender`,
  `maxToRenderPerBatch`, and `windowSize`, and fixed row heights via
  `getItemLayout` where applicable.
- Images in lists are thumbnails decoded at display size through
  `expo-image`; full resolution decode in a scrolling list is a memory
  incident waiting for a low-end device.

## Background and lifecycle

- Pause animations, timers, and media on blur and background. Stop audio
  resources when leaving a screen.
- Handle Android process death (state restoration from persistence, not
  memory) and iOS scene backgrounding with the same discipline: anything
  the user would lose must already be saved.

## Measurement protocol (low-end Android focus)

1. Release build, production profile, on a Galaxy A15 class device.
2. Five cold starts with process kills between runs; report the median
   to first interactive screen.
3. Scroll the heaviest list and run the heaviest transition while
   recording frame times (Perfetto or the in-app frame meter in a
   preview build).
4. Record memory after cold start and after a navigation loop through
   core screens; retained growth across the loop means a leak until
   proven otherwise.
5. Attach the numbers to the release checklist
   (`../../release/release-checklist.md`).
