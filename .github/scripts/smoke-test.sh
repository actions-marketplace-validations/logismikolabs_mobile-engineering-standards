#!/usr/bin/env bash
# Smoke-tests templates/scripts/size-report.mjs behaviour. Exits non-zero on any surprise.
set -euo pipefail

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
SCRIPT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cp "$SCRIPT_DIR/templates/scripts/size-report.mjs" "$TMP/"
cd "$TMP"

head -c 100000 /dev/zero > app.aab

# --check without a baseline must fail, not silently pass
if node size-report.mjs app.aab --check 2>/dev/null; then
  echo "FAIL: --check without baseline passed" >&2; exit 1
fi

# Record baseline, then grow the artifact by >10%: --check must fail
node size-report.mjs app.aab --baseline >/dev/null
head -c 200000 /dev/zero >> app.aab
if node size-report.mjs app.aab --check 2>/dev/null; then
  echo "FAIL: --check passed despite >10% growth" >&2; exit 1
fi

# Unknown flags must be rejected
if node size-report.mjs app.aab --bogus 2>/dev/null; then
  echo "FAIL: unknown flag accepted" >&2; exit 1
fi

# Artifacts are format-agnostic: same growth rule must fire for .ipa
head -c 50000 /dev/zero > app.ipa
node size-report.mjs app.ipa --baseline >/dev/null
head -c 100000 /dev/zero >> app.ipa
if node size-report.mjs app.ipa --check 2>/dev/null; then
  echo "FAIL: --check passed for .ipa despite >10% growth" >&2; exit 1
fi

echo "smoke-test OK"
