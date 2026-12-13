# Games

Applies to games on every engine (Unity, Unreal, Godot, Flutter,
React Native, native). Universal budgets in
`performance-principles.md` still apply; this file adds the game
specific failure modes they do not reach. Simulation separate from
rendering and a controlled game loop are in
`architecture-principles.md`.

## Frame pacing

- The frame budget is metronomic, not average: p95 frame time at or
  under 16.7 ms for a 60 FPS target (8.3 ms at 120 Hz), measured with
  platform frame metrics (Android FrameMetrics/macrobenchmark,
  iOS Metal system trace), never FPS counters alone.
- Shader and material compilation happens before gameplay: prewarm
  shaders during loading screens and asset streaming, and treat
  first-use hitches as defects. A hitch users feel every session is a
  frame-budget failure even when the average FPS looks fine.
- Frame pacing survives backgrounding: pause simulation, audio, and
  network loops on inactive; resume without a burst of catch-up
  frames or a time jump in physics.

## Assets and streaming

- Textures ship compressed in GPU formats per platform (ASTC on
  Android and modern iOS), sized to the largest display they render
  at. Uncompressed or PNG textures in shipped builds are a size and
  memory defect; measure with `mes size --analyze` before arguing.
- Large worlds stream: content packs download on demand, levels load
  asynchronously with progress, and memory ceilings are set per
  platform tier so a low-end reference device degrades texture
  resolution instead of crashing.
- Audio is compressed (Opus/AAC), pooled, and capped in simultaneous
  voices; audio memory counts against the same budget as textures.

## Input, latency, and thermals

- Input-to-photon latency is measured, not assumed: input sampling,
  simulation, render, and display pipeline stages each carry a share
  of the frame budget, and touch latency regressions fail like frame
  regressions.
- Sustained sessions respect thermal limits: long-play performance is
  profiled after at least 15 minutes of continuous play on the
  reference device, and quality scaling (resolution, particles,
  shadows) steps down thermally before frame time degrades.
- Battery drain is a quality signal: wake locks, background audio,
  and network polling follow the platform rules in
  `platforms/android.md` and `platforms/ios.md`, with no exceptions
  for gameplay loops.

## Saves and fairness

- Progress saves are atomic (write-temp-then-rename or transactional
  store) and versioned, so a kill mid-save never corrupts a profile.
- Cloud saves resolve conflicts by rule (last-write with a server
  revision check), never by silent overwrite, and the rule is tested
  with two devices.
- Controllers, remotes, and keyboard input are first-class where the
  platform expects them: every menu reachable without touch, focus
  visible at all times, and no gesture-only actions for core flows
  (the accessibility rules in `accessibility.md` apply unchanged).
