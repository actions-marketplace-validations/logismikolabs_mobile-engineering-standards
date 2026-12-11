# Testing and QA

- Unit tests for business logic; integration tests for important workflows;
  E2E tests for critical user journeys. Test release builds, not only dev
  builds. Per-stack tooling: Jest/Detox or Maestro (Expo/RN), Vitest or
  Playwright at device level plus `cap` CLI checks (Capacitor), JUnit and
  Espresso or Compose UI tests (native Android), XCTest and XCUITest
  (native iOS), flutter_test and integration_test (Flutter).
- Physical-device matrix minimum: the reference devices (Galaxy A15 class
  for Android, iPhone 12 for iOS), one smaller screen, one larger; multiple
  OS versions where feasible. Simulators and emulators supplement, never
  replace, device testing.
- Scenario checklist before production releases:
  - Offline behaviour and poor-network behaviour (slow, flaky, captive)
  - App backgrounding, resumption, process termination and recovery
  - Permission denial for every requested permission
  - Deep links and universal links, system back or swipe navigation,
    edge-to-edge layout, keyboard insets, orientation and font-scale changes
  - Upgrade from the previous production version; DB migration correctness
  - Low-memory behaviour under pressure (see `performance-principles.md`)
  - Permission purpose strings and denial copy read correctly in context
- Monitor after release: store quality dashboards (Play Console Android
  vitals: crashes, ANRs, cold start, excessive battery use; App Store
  Connect crashes and MetricKit hangs), plus crash reports per the
  project's chosen reporting. Zero critical crashes is the release gate;
  regressions are investigated like size regressions.
- Performance verification per release: startup time, memory, dropped
  frames or 60 FPS claim, CPU and main-thread profiles on the reference
  device (stack profilers listed in each `stacks/` file).
