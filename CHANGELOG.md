# Changelog

All notable changes to this project will be documented in this file.
The website changelog page is generated from repository content at
<https://logismikolabs.github.io/mobile-engineering-standards/changelog/>;
this file is the plain-text record for repository browsers.

## 0.1.0 - 2026-12-13

- Standards: core principles and universal budgets (15 MB simple /
  25 MB medium store delivery size, 2.5 s cold start on reference
  devices, 60 FPS target, zero known critical crashes), Android and
  iOS platform rules, five stack tracks (Expo/React Native and
  Capacitor piloted; native Android, native iOS, and Flutter draft),
  tooling, and release gates.
- Doctor CLI (`@logismikolabs/mes` tarball): full scan over config,
  dependency policy and license scan, assets, size gates with
  `mes size --analyze`, committed-secret scan, permission inventory
  with cleartext detection, Gradle build hygiene, and Expo Doctor
  when installed. `mes init` writes a project's quality gates.
- Agent skill: the full standards bundled for compatible agents,
  installed with `mes skill install` to the global agents location.
- Documentation site: <https://logismikolabs.github.io/mobile-engineering-standards/>,
  synced from repository Markdown on every deploy.
- GitHub Action: the doctor also runs as the
  [Mobile Engineering Standards Doctor](https://github.com/logismikolabs/mobile-engineering-standards)
  composite action (`@v0.1.0`), with the same checks, a job-summary table,
  and `exit-code` / `json-report` outputs.
