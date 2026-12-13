# Expo Offline and Storage

Universal rules: `../../core/networking-and-data.md` and
`../../core/security.md`. This file maps them to Expo modules.

## Storage selection

| Need | Use | Never |
|---|---|---|
| Small non-sensitive settings | AsyncStorage (`@react-native-async-storage/async-storage`) | SecureStore (it is slow and size-limited by design) |
| Tokens and secrets | `expo-secure-store` (Keychain on iOS, Keystore-backed on Android) | AsyncStorage or any plain storage |
| Structured relational data, offline queues, anything queried | `expo-sqlite` with indexed tables and migrations | JSON blobs in AsyncStorage pretending to be a database |
| Files (media, downloads, content packs) | `expo-file-system` with cache and document directories used deliberately | Bundled assets for downloadable content |

## Offline behavior

- Design the offline state as a first-class screen state, not an error
  toast: cached content renders, stale badges show the last refresh time,
  writes queue visibly.
- Mutation queue: outbound writes persist in SQLite with idempotency keys,
  retry with backoff when connectivity returns, and surface conflicts to
  the user instead of silently overwriting.
- Reads: cache-first for content screens, network refresh in the
  background, cancellable on unmount.
- Startup: never block first render on database reads of large tables or
  on network. Hydrate from the smallest possible snapshot, then fill in.

## SQLite discipline

- One database open path, owned by `src/core/db`. Migrations are ordered,
  numbered, and tested by upgrading a fixture database from every shipped
  schema version before release.
- Indexes on every foreign key and every filtered or sorted column used
  by list screens.
- Batch writes in transactions; no write amplification on scroll or
  animation paths.
- WAL mode where the platform build supports it; vacuum strategy decided
  for long-lived databases, not left to chance.

## Secure storage discipline

- SecureStore holds small secrets only: auth tokens, refresh tokens,
  encryption keys. Anything larger belongs encrypted in the database with
  a key from SecureStore.
- Set Keychain accessibility deliberately on iOS (default is restrictive;
  loosen only with a documented reason). On Android, expect Keystore
  backed values to be device bound.
- Token refresh happens in the networking layer with a single-flight lock,
  so parallel requests cannot race refreshes. See the starter template
  (`../../templates/expo-starter/`) for a reference implementation.

## Bundle versus downloaded content

Files that ship with the app count against the size budget on every
install. Content packs, level data, and media libraries downloaded after
first launch keep the base artifact small. The cost lands on the user's
connection instead: downloads need progress, resume, and integrity
checks (checksum recorded in the asset manifest or content metadata).
