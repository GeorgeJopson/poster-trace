#!/usr/bin/env bash
# Fails if run in a git worktree rather than the main checkout. The npm
# scripts that touch a database or Docker run it first: a worktree nested in
# the main checkout would use the main checkout's local database, and
# db:reset would wipe it (ADR 0024).
# Usage: bash scripts/forbid-in-worktree.sh
set -euo pipefail

git_dir="$(git rev-parse --path-format=absolute --git-dir)"
common_dir="$(git rev-parse --path-format=absolute --git-common-dir)"

if [[ "$git_dir" != "$common_dir" ]]; then
  echo "This script can't run in a git worktree: it would use the main" >&2
  echo "checkout's database or Docker containers. Run it in the main" >&2
  echo "checkout, or in an isolated environment (#165). See ADR 0024." >&2
  exit 1
fi
