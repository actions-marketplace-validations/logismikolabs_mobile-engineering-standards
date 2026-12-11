# Architecture Principles

Applies to every stack. Stack specific tooling and framework rules live in
`stacks/`; store and OS rules live in `platforms/`.

- Most recent stable framework and SDK versions compatible with the project.
  Development builds that match production configuration, never demo or
  playground runtimes for production-oriented work.
- Prefer generated project scaffolding and configuration over hand-maintained
  generated code. Configure through the framework's supported hooks
  (config plugins, workspace settings, project files), then verify the
  generated output.
- Separate UI, business logic, data access, and platform-specific code.
  Keep modules independent; avoid unnecessary abstraction layers.
- Strong typing in strict mode wherever the stack supports it (TypeScript
  strict, Swift 6 concurrency checking, Kotlin null safety with warnings as
  errors in CI, Dart analyzer strict modes). Avoid escape hatches (`any`,
  force unwraps, unchecked casts) without a recorded reason.
- Lazy load noncritical screens and features; do not initialize every
  feature at startup. Platform specific files or modules only for real
  platform differences.
- One navigation solution per app; native navigation primitives where the
  platform offers them; no nested navigator sprawl.
- State lives close to its consumer (see `networking-and-data.md`). Never
  put large or rapidly changing objects in global state.
- Game apps: simulation separate from rendering, controlled game loop,
  pause and stop loops on background or inactive, progress saved safely
  against unexpected termination.
