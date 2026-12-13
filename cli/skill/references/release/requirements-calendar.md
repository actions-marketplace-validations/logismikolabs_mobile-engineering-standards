# Store and Toolchain Requirements Calendar

The dated floors that move on the stores' schedules, collected in one
place for release planning. Rules live in `platforms/android.md` and
`platforms/ios.md`; this calendar only tracks when floors change.
Re-verify every entry at release time against the linked authority.

| Window | Requirement | Authority |
|---|---|---|
| Every August 31 | Play target API floor rises for new apps and updates (Android 16 / API 36 from August 31, 2026) | Play target API level requirements |
| In force since November 1, 2025 | New Play binaries must support 16 KB page sizes (native library alignment) | Play Console policy communications |
| Every spring | App Store Connect SDK floor rises (Xcode 26 with the iOS 26 SDK required since April 28, 2026) | Apple Upcoming Requirements |
| Since September 9, 2026 | Uploaded iOS/iPadOS apps must target iOS 13 or later | Apple Upcoming Requirements |
| Since January 31, 2026 | Current age-rating questions must be answered in App Store Connect or submissions interrupt | Apple Upcoming Requirements |
| Ongoing | Privacy manifest coverage expands by SDK category; third-party SDK manifests are submission requirements | Apple Upcoming Requirements |
| April 30, 2027 | Node.js 22 (House lifecycle) end of life; tooling CI pins move to Node 24+ well before | Node.js release schedule |

Planning rule: an annual "requirements refresh" release in the first
quarter of each year absorbs the spring floors before they bite, and
the August Play floor is planned into the summer release train. A
project pinned to a standards version records that version in its
README; adopting a newer standards release re-checks this calendar in
the same pull request.
