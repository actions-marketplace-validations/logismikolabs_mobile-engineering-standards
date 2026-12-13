# Observability

Applies to every platform and stack. Crash and performance telemetry
is how the budgets in `core/performance-principles.md` stay honest
after release; it is also personal data, so it is governed by the same
rules as analytics (`security.md`).

## Crash reporting choice

Record the choice in the project README against these criteria, in
this order:

1. Symbolication: the service ingests dSYMs (iOS) and native symbol
   files plus R8/ProGuard mapping files (Android) for every release,
   and rejects or flags builds whose symbols are missing. An
   unsymbolicated crash stack is an undebuggable crash.
2. Redaction: breadcrumbs, logs, and attached files pass through the
   redaction rules in `security.md` (no tokens, no personal data) at
   the client, before upload. Server-side redaction is a second layer,
   never the only one.
3. Offline behavior: reports queue on device without user-visible
   delay and flush on next launch. Telemetry never blocks startup,
   the exact failure the cold-start budget exists to prevent.
4. Data residency and retention: where reports are stored, how long
   they are kept, and whether they feed the Data Safety declaration
   and App Store privacy labels (`security.md` inventory). Hosted
   services usually satisfy this with a data-processing addendum;
   self-hosted satisfies it with operational burden. Either is valid;
   unrecorded is not.
5. Release health signals: the service (or platform vitals: Android
   vitals, MetricKit) emits the rates the rollout gates in
   `release/release-checklist.md` consume: crash-free users and
   sessions, ANR/hang rate, cold-start distribution.

## Analytics and logging

- Collect the minimum event set that answers a product question.
  Every event and property is listed in the data inventory before it
  ships; an unlisted property is a privacy defect, not a telemetry
  detail.
- No personal data, identifiers, or free-text user input in event
  names, property keys, or log lines. User IDs, where they exist at
  all, are rotating pseudonymous identifiers, never emails or names.
- Analytics SDKs are dependencies: permission demands, data
  collection, and binary size impact are audited like any other SDK
  (`core/dependency-policy.md`) and their data flows appear in the
  privacy manifest and Data Safety answers.
- Debug logging stays behind build flags that are off in release
  builds. Verbose logs that ship are log surface area for the
  redaction rules to fail on.

## Alert defaults

Service release health is defined by the release SLOs in
`release/release-checklist.md`. Alert on approach, not arrival:

- Crash rate at 50% of the Play bad-behavior threshold (0.55% overall)
  sustained over a rollout stage, or any new crash fingerprint above
  100 events in 24 hours.
- ANR or hang rate at 50% of its threshold (0.24% overall) over the
  same window.
- Cold-start p75 regressing more than 10% against the previous
  release's recorded baseline (the same growth rule as artifact size).

Projects may tighten these defaults in their README; loosening them
past the store thresholds is not available, because the thresholds
themselves carry discoverability consequences.
