#!/usr/bin/env bash
# Sets up a new git worktree so it can run the app and every npm script:
# copies the main checkout's .env, links the worktree to the same Netlify
# project, and installs dependencies. Claude Code's WorktreeCreate hook
# (scripts/worktree-create.sh) runs it; run it yourself in a worktree you
# create with `git worktree add`. Output goes to stderr.
# Usage: scripts/setup-worktree.sh [<worktree>]   (default: the current one)
set -euo pipefail

cd "${1:-.}"
dir="$(git rev-parse --show-toplevel)"
main="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"
cd "$dir"

if [[ "$dir" == "$main" ]]; then
  echo "setup-worktree: $dir is the main checkout, not a worktree" >&2
  exit 1
fi
# The Netlify CLI takes the nearest folder above with a .git directory as the
# project root, so in a worktree inside the main checkout it would use, and
# `npm run db:reset` would wipe, the main checkout's local database.
if [[ "$dir/" == "$main/"* ]]; then
  echo "setup-worktree: $dir is inside the main checkout; create worktrees" \
    "outside it, e.g. in $(dirname "$main")/$(basename "$main")-worktrees/" >&2
  exit 1
fi

if [[ -f "$main/.env" && ! -e .env ]]; then
  cp "$main/.env" .env
fi

# `netlify dev` and scripts/seed.ts keep local Blobs under the project's
# siteId. Copy only that: the main checkout's state.json also holds the
# address of its running local database.
site_id="$(jq -r '.siteId // empty' "$main/.netlify/state.json" 2>/dev/null || true)"
if [[ -n "$site_id" && ! -e .netlify/state.json ]]; then
  mkdir -p .netlify
  jq -n --arg siteId "$site_id" '{siteId: $siteId}' > .netlify/state.json
fi

npm ci --prefer-offline --no-audit --no-fund >&2
