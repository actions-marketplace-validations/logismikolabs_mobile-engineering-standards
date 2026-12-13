# Reference Benchmark App Protocol

A deliberately ordinary app that measures the universal budgets on the
reference devices, so piloted labels rest on repeatable evidence
instead of one-off pilots. Build it once per stack track that seeks
piloted status; record results in `results.json` in this folder.

## The app

One screen set, no accounts, no network:

1. Cold start to first interactive frame (forces real startup work).
2. A scrollable list of at least 200 rows with images (scroll jank and
   image decode memory).
3. A detail screen opened from the list (navigation latency).
4. One modal sheet or dialog (gesture and dismiss latency).

Ship production build configuration only: minification and shrinking
on, release signing, no debug tooling in the measured build.

## Measurement protocol

- Devices: Galaxy A15 class (Android) and iPhone 12 (iOS), factory
  reset or known-clean state, on mains power or above 50% charge,
  radios in the state a user would have.
- Cold start: 10 cold launches after force-stop, report the median
  and p75. Android: Macrobenchmark startup (or `am start -W` TotalTime
  labeled as such). iOS: signpost/manual timing to first interactive
  frame.
- Scroll: one standardized swipe sequence over the list; report
  dropped-frame percentage and p95 frame time from platform tooling.
- Size: record AAB/IPA raw size, universal artifact size, and the
  store delivery estimate with the method named, plus installed size
  on each reference device.
- Every run records: date, standards version, stack and framework
  versions, device model and OS build, and the exact commands used.
  A result row without method is not evidence.

## Recording

Append one object per run to `results.json` (schema in the file).
Promotion rule: a track moves draft to piloted when a reference-app
run on the reference devices meets the budgets in
`core/performance-principles.md`, and the record links the run.
Flagship or emulator runs are recorded as device evidence only and
never promote a track.
