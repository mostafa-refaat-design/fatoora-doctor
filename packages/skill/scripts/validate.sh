#!/usr/bin/env sh
# Runs the fatoora-check CLI: a built copy next to the repo, or one already on PATH.
# The npm registry name is currently a placeholder stub, so this never falls back to npx.
here="$(cd "$(dirname "$0")" && pwd)"
local_cli="$here/../../cli/dist/fatoora.js"
if [ -f "$local_cli" ]; then exec node "$local_cli" "$@"; fi
if command -v fatoora-check >/dev/null 2>&1; then exec fatoora-check "$@"; fi
cat >&2 <<'MSG'
fatoora-check is not installed here. Install it from the GitHub release, not from npm:
  curl -LO https://github.com/mostafa-refaat-design/fatoora-doctor/releases/download/v0.1.0/fatoora-check-0.1.0.tgz
  npm install -g ./fatoora-check-0.1.0.tgz
MSG
exit 2
