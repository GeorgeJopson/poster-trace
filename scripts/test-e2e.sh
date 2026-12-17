#!/usr/bin/env bash
# Runs the end-to-end tests against this checkout's own local database and
# its own `netlify dev`, so several checkouts (e.g. git worktrees) can run
# them at the same time without affecting each other. Extra args go to
# Playwright.
# Usage: npm run test:e2e [-- <playwright args>]
set -euo pipefail

# Pick two ports that are free right now for `netlify dev` and the Next.js
# server behind it, instead of the fixed 3000 and 3001 in netlify.toml, so
# this run never collides with, or reuses, another checkout's server.
# playwright.config.ts reads them.
read -r E2E_PORT E2E_TARGET_PORT < <(node "$(dirname "$0")/free-ports.mjs" 2)
export E2E_PORT E2E_TARGET_PORT

npm run db:reset
npx playwright test "$@"
