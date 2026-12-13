# Security Policy

## Reporting a vulnerability

Please **do not** open a public issue for security problems (for example,
a template or script that could leak a secret or mislead a build).

Use [GitHub private vulnerability reporting](https://github.com/logismikolabs/mobile-engineering-standards/security/advisories/new).
You get an acknowledgement, and fixes are coordinated before any
public disclosure.

## Scope notes

This repository contains documentation and copy-paste templates; no
runtime service or hosted component. The main risks are in the templates
themselves (`templates/scripts/size-report.mjs`, EAS/Gradle guidance) and
in any project that adopts them; reports about those are welcome here.

Standards content (`core/security.md`) is guidance for adopting
projects, not a guarantee; always review against your own threat model.
