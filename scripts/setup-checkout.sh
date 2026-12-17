#!/usr/bin/env bash
# Gets a checkout ready to work in. Safe to run any number of times: it only
# does what's missing. The git hooks run it, so a new worktree is set up
# when it's created and, failing that, before its first commit.
#   - In a worktree, copies .env from the main checkout, because gitignored
#     files aren't shared between checkouts.
#   - Runs `npm ci` if node_modules is missing.
# Usage: scripts/setup-checkout.sh
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

# Only a worktree's .git is a file.
if [[ -f .git && ! -f .env ]]; then
  main_checkout="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"
  if [[ -f "$main_checkout/.env" ]]; then
    echo "setup-checkout: copying .env from $main_checkout" >&2
    cp "$main_checkout/.env" .env
  else
    echo "setup-checkout: no .env in $main_checkout to copy; create one (see README.md)" >&2
  fi
fi

if [[ ! -d node_modules ]]; then
  echo "setup-checkout: node_modules is missing, running npm ci" >&2
  npm ci >&2
fi
