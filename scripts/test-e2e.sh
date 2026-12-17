#!/usr/bin/env bash
# Runs the end-to-end tests against this checkout's own local database and
# its own `netlify dev`, on ports that are free right now, so several
# checkouts (e.g. git worktrees outside this one) can run them at the same
# time. Resets this checkout's local database first, deleting its data.
# Extra args go to Playwright.
# Usage: npm run test:e2e [-- <playwright args>]
set -euo pipefail

# playwright.config.ts reads these, instead of the fixed 3000 and 3001 in
# netlify.toml, so this run never collides with, or reuses, another server.
read -r E2E_PORT E2E_TARGET_PORT < <(node "$(dirname "$0")/free-ports.mjs" 2)
export E2E_PORT E2E_TARGET_PORT

npm run db:reset
npx playwright test ${1+"$@"}
