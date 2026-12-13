# Security and Privacy

Applies to every platform and stack.

- Never hardcode secrets or API keys in client code; never commit
  credentials to git. Environment configuration via build secrets (EAS
  secrets, CI secrets, signing managers); `.env` files gitignored.
- Sensitive local values (tokens) in platform secure storage only: Expo
  SecureStore, iOS Keychain, Android Keystore backed storage. Small values
  only. Never passwords or secrets in plain preferences storage
  (AsyncStorage, SharedPreferences, UserDefaults, shared_preferences).
  Implement token refresh properly; do not stash credentials to avoid it.
- HTTPS exclusively (platform enforcement: Android cleartext policy, iOS
  App Transport Security). Validate API responses and all user input; do
  not expose internal error messages to users.
- For first-party API endpoints, pin certificates or public keys only
  with a documented rotation and failure plan. Pinning without rotation
  turns a routine certificate change into an outage, and a pinned
  client that cannot recover fails closed on every user device.
- Never log sensitive information (tokens, personal data), including in
  crash reports and analytics.
- Request only necessary permissions, at point of use, with a plain language
  purpose string where the platform requires one; justify each permission
  in the project README. No unnecessary background modes or services.
- Minimize personal-data collection. Maintain a data inventory in the
  project README (what is collected, why, where it goes); it feeds both
  the Play Console Data Safety declaration and the App Store privacy
  labels (plus the iOS privacy manifest, see `platforms/ios.md`). Review
  third-party SDKs (ads, analytics, crash) against that inventory before
  adding; record their size impact too.
- Protect sensitive data in backups where the platform backs up app data
  (Android backup rules, iOS backup exclusions for sensitive files).
- Lockfiles committed; production dependency versions pinned.

## Verification baseline

Map the release security review to the OWASP MASVS controls (version
2.1): STORAGE, CRYPTO, AUTH, NETWORK, PLATFORM, CODE, RESILIENCE, and
PRIVACY. The rules above cover the everyday subset (storage, network,
platform permissions, privacy inventory); MASVS adds the checks this
list does not spell out, including cryptographic choices, auth token
lifecycle, code quality gates, and resilience against tampering on
untrusted devices. Use the OWASP MASTG (2.0) as the testing guide when
a release review needs test cases behind a control. A control with no
evidence at release time is an open finding, not an assumption.
