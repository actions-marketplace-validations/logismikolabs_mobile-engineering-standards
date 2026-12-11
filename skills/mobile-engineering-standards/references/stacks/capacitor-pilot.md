# Capacitor Pilot Record: Universal TV Remote

Status evidence for the Capacitor track's piloted label. This pilot
measured size budgets on a real shipped Capacitor app. Reference-device
cold start verification is still pending; see Limitations.

## Pilot subject

- App: Universal TV Remote (`com.universaltvremote.app`)
- Version: 1.1.8 (versionCode 10)
- Source commit: `d514af6b406715b28de46cc4ecabda20f90f1de4`
- Form: local static web app in the Capacitor shell (no remote URL),
  Android only in this pilot. iOS was not built (no macOS builder or
  signing in this environment).
- Measurement date: 2026-12-11

## Method

1. Production Android bundle and APK built from the app's own Gradle
   project (`gradlew bundleRelease` and `assembleRelease`, JDK 21,
   Gradle 9.9.3 wrapper). Both builds succeeded with the app's release
   signing configuration.
2. Store delivery size estimated with bundletool 1.18.1
   (`build-apks --connected-device`) for the connected phone
   (Galaxy SM-S948B, arm64-v8a, xxhdpi, English). The estimate is the sum
   of compressed split APK entries. It is labeled an estimate, not a Play
   Console measurement.
3. Baselines recorded with `templates/scripts/size-report.mjs` into the
   pilot app's `size-baseline.json` (schema version 2, keyed by
   app id, platform, and artifact type).
4. Release APK installed via ADB. Cold start measured with
   `am start -W` over five force-stop launches. The phone is a flagship
   (SM-S948B), not the Galaxy A15 class reference device, so startup
   numbers below are device evidence only, not budget verification.

## Measured sizes

| Artifact | Bytes | MiB | Notes |
|---|---:|---:|---|
| Static asset bundle (`static/` zipped) | 1,924,289 | 1.84 | Raw static dir total is 2,066,526 bytes; logos are 1,900,512 of it |
| Android AAB (raw artifact) | 8,604,741 | 8.21 | Compressed bundle as produced by Gradle |
| Universal APK (raw artifact) | 19,086,056 | 18.20 | All ABIs and densities in one APK |
| Estimated store delivery size (SM-S948B splits) | 18,833,347 | 17.96 | Bundletool split estimate, not a Play Console figure |

Budget reading: estimated delivery size misses the 15 MB simple tier and
passes the 25 MB medium tier. The pilot app is therefore classified
medium, not simple. Universal APK size is not the budget number; the
split estimate is.

## Cold start (flagship only, not reference evidence)

`am start -W` TotalTime over five cold launches on SM-S948B:
235 ms (first launch after install), then 139, 114, 109, 117 ms.
Median excluding the first launch: 117 ms. These numbers show the shell
starts quickly on a flagship; they do not verify the 2.5 s budget on a
Galaxy A15 class device.

## Findings against the Capacitor standard

1. **R8 shrinking is off in the pilot app** (`minifyEnabled false` in
   `android/app/build.gradle`). DEX entries dominate the universal APK
   (about 16.4 MB uncompressed of 19.6 MB total). Enabling release
   minification with Capacitor keep rules is the largest known size
   lever and should be tested before the next release; it was not
   changed during this pilot because the pilot measures the shipped
   configuration as-is.
2. **Logo PNGs dominate the asset bundle.** 24 logo files are
   1,900,512 of 2,066,526 static bytes (about 92 percent). Resizing
   logos to their actual display widths and converting to WebP through
   the asset factory is the cheapest asset win available.
3. **Delivery size follows DEX, not assets.** Even eliminating half the
   logos would not bring delivery under the simple tier while DEX stays
   unshrunk. Size work order: R8 first, logos second.
4. **Local content works as designed.** The installed release build
   loads the bundled web app from the WebView without a dev server, and
   the empty state renders correctly on device. Remote-server features
   (TV discovery and control) depend on the user's LAN services and were
   out of scope for the size pilot.

## Limitations and remaining verification

- Cold start and frame behavior on a Galaxy A15 class device (and an
  iPhone 12 for iOS) are still unverified. The piloted label for this
  track rests on size verification; startup verification is pending a
  reference-device session.
- iOS artifact size and signing flow were not exercised (no macOS or
  EAS credentials in this environment).
- Store delivery size is a bundletool estimate for one device
  configuration (arm64-v8a, xxhdpi, English), not the Play Console
  reported figure for version 1.1.8.
- The pilot app's own `size-baseline.json` is recorded but was not
  committed in that repository as part of this pilot. Adopting projects
  should commit their baseline with the release that explains it.
