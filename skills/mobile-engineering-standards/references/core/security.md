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
