#!/usr/bin/env sh
# Runs the fatoora-check CLI: a built copy next to the repo, or npx once the package is published.
here="$(cd "$(dirname "$0")" && pwd)"
local_cli="$here/../../cli/dist/fatoora.js"
if [ -f "$local_cli" ]; then exec node "$local_cli" "$@"; fi
exec npx --yes fatoora-check "$@"
