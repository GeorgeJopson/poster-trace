#!/usr/bin/env bash
# Claude Code's WorktreeCreate hook (see .claude/settings.json). Creates the
# worktree beside the main checkout, in ../<repo>-worktrees/<name>, not in
# .claude/worktrees/: the Netlify CLI takes the nearest folder above with a
# .git directory as the project root, so in a worktree nested in the main
# checkout it would use, and reset, the main checkout's local database.
# Reads the hook's JSON on stdin and prints the worktree's path last, as
# Claude Code expects. Everything else goes to stderr.
# Usage: scripts/worktree-create.sh <<< '{"name": "<name>", "cwd": "<dir>"}'
set -euo pipefail

input="$(cat)"
name="$(jq -r '.name' <<<"$input")"
cwd="$(jq -r '.cwd // empty' <<<"$input")"
cd "${cwd:-$PWD}"

if [[ ! "$name" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]]; then
  echo "worktree-create: invalid worktree name: $name" >&2
  exit 1
fi

# The main checkout, even when this runs in another worktree.
main="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"
dir="$(dirname "$main")/$(basename "$main")-worktrees/$name"

# Branch from this checkout's HEAD, like Claude Code's own worktrees.
git worktree add -b "worktree-$name" "$dir" HEAD >&2

# The hook replaces Claude Code's worktree creation, so .worktreeinclude
# isn't applied: copy .env here instead, and install dependencies so the
# agent can run the npm scripts straight away.
if [[ -f "$main/.env" ]]; then
  cp "$main/.env" "$dir/.env"
fi
(cd "$dir" && npm ci --prefer-offline --no-audit --no-fund) >&2

echo "$dir"
