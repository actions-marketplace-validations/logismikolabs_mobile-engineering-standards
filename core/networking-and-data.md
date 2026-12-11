# Networking, State, and Data Storage

Applies to every stack. Platform secure storage choices live in
`core/security.md`; database technology choices are per stack.

## Networking

- Avoid unnecessary API calls. Deduplicate identical requests, cancel
  in-flight requests when a screen or task is abandoned, and set timeouts.
- Cache frequently requested data with an explicit freshness policy.
- Paginate large datasets; request only the fields the UI uses.
- Retry with exponential backoff for idempotent requests only. Never blind
  retry non-idempotent writes.
- Avoid polling where push notifications or another event mechanism fits.
- Handle offline conditions with a usable state, not a dead end. Do not
  block initial rendering on noncritical network calls; show loading
  states and fetch in parallel after mount.
- Compress large payloads where beneficial. HTTPS only (TLS requirements
  per platform in `platforms/android.md` and `platforms/ios.md`).
- Keep API keys and secrets out of client code (see `security.md`).

## State placement

- Local component state first, as close to the consumer as possible.
- Shared stable state in a small store or context with infrequent updates.
  Avoid putting rapidly changing or large objects in global state.
- Derive values during render or memoize genuinely expensive derivations;
  do not store derivable state.

## Persistence

- Persist only what must survive restarts.
- Small, non-sensitive key value data: platform preferences storage
  (AsyncStorage, SharedPreferences/DataStore, UserDefaults, shared_preferences).
- Structured or larger datasets: a real database (SQLite based in every
  stack here) with indexes on frequently queried fields, batched writes,
  and written migrations. Test upgrade migrations before every release.
- Sensitive values: platform secure storage only (see `security.md`).
- Avoid synchronous disk work on the UI thread and avoid reading the whole
  database during startup.
