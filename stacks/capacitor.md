# Stack: Capacitor

Status: **piloted** (size budgets verified on Universal TV Remote 1.1.8;
see the [pilot record](capacitor-pilot.md). Reference-device cold start
verification is pending.

Size budgets below rest on that pilot's measurements. Treat startup
numbers as unmeasured until a baseline release confirms them on the
reference devices.

Platform rules: `platforms/android.md`, `platforms/ios.md`, which apply
unchanged because Capacitor ships native Android and iOS shells.

## Mental model

A Capacitor app is a web app (HTML, CSS, JavaScript) inside a native
shell. The size and performance budget is therefore two budgets:

1. **Web bundle budget:** the JS, CSS, fonts, and images inside `www/`.
   This is what you control first and where most bloat lives.
2. **Native shell cost:** the Capacitor runtime, WebView glue, icons,
   splash assets, and every native plugin you add. Each plugin is a
   native dependency with its own binary size; vet it like one
   (`core/dependency-policy.md`).

Both count toward the delivered size budgets in
`core/performance-principles.md`. Measure the final AAB and IPA. The web
folder alone understates what ships.

## Size

- Analyze the production web bundle (`tooling/bundle-analysis.md`).
  Code split by route; lazy load heavy features; drop unused CSS; subset
  fonts to the weights and character sets actually used; compress images
  to WebP and right-size them (512 to 1024 px usually enough).
- Framework choice is a size decision. A full framework that ships a large
  runtime must justify itself against the 15 MB simple app budget; for
  simple apps a small framework or vanilla bundle often wins.
- Remove demo assets, source maps, and unminified builds from the shipped
  bundle. Verify what `cap sync` copies into the native projects.
- Plugins: prefer official Capacitor plugins; for community plugins check
  maintenance status, native binary footprint, and permission demands
  before adding. Two plugins doing the same job is a defect.
- Stay on the current Capacitor major line (Capacitor 9 at the time of
  writing). Cordova compatibility is optional in current majors and is
  added only when a Cordova plugin requires it, so treat every Cordova
  plugin as a native dependency with its own size and maintenance cost,
  and remove it when a Capacitor-native equivalent exists.

## WebView performance

- WKWebView (iOS) and Android WebView differ in speed and capability;
  test on the reference devices (Galaxy A15 class, iPhone 12), never only
  on desktop Chrome.
- Keep the initial HTML small: inline critical CSS, defer noncritical JS,
  and avoid blocking the first paint on web fonts (use `font-display:
  swap` or preload the one critical weight).
- Animations run on compositor friendly properties (transform, opacity).
  Avoid layout thrash, long tasks over roughly 50 ms on the main thread,
  and scroll handlers doing layout work.
- Lists: virtualize long lists in the web app; never render thousands of
  DOM nodes for data that scrolls.
- Images: `srcset` with device sized variants; lazy load below the fold;
  decode budgets are the thumbnail rules from the Expo track.

## Startup

- The web app's first paint is the cold start the user sees. Budget it
  like `core/performance-principles.md`: minimal blocking JS before first
  paint, deferred feature initialization, no artificial splash delays
  beyond native splash sync.
- Preload nothing the first screen does not need. Service workers and
  caches warm after first paint, not before.

## Security specifics

- Ship a strict Content Security Policy. No `unsafe-inline` or
  `unsafe-eval` without a documented reason; no remote code loading.
- Treat every plugin bridge call as an API surface: validate inputs from
  the web layer before native code acts.
- Live updates: store rules permit updating web content, never updates
  that change the app's purpose or smuggle native behavior past review.
  Keep live update configuration signed and rollback capable, and record
  the policy decision in the project README.
- Local storage: web storage (localStorage, IndexedDB) is plain storage.
  Sensitive values go through a Keychain/Keystore backed plugin or a
  native secure storage implementation (see `core/security.md`).

## Build and release

- `npm run build`, then `npx cap sync`, then native builds per platform
  (`platforms/android.md` for AAB and signing, `platforms/ios.md` for
  Xcode signing, provisioning, and TestFlight).
- CI must run the web bundle analysis and fail on budget regressions
  before the native build starts; see `templates/capacitor/`.
- Capacitor doctor (`npx cap doctor`) in CI alongside typecheck, lint,
  and tests (`tooling/ci-gates.md`).

## Profiling

- Web: Chrome DevTools performance panel against an attached Android
  WebView; Safari Web Inspector for WKWebView on iOS.
- Native: Android Studio profiler and Xcode Instruments for shell level
  bottlenecks (bridge overhead shows up as many small native calls; batch
  plugin calls instead of chatting per item).
