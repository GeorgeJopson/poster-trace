#!/usr/bin/env bash
# Claude Code's WorktreeRemove hook (see .claude/settings.json), the pair of
# scripts/worktree-create.sh. Never loses work: it fails, keeping the
# worktree, if the worktree has uncommitted changes or untracked files, and
# keeps the worktree's branch if it has unmerged commits.
# Usage: scripts/worktree-remove.sh <<< '{"worktree_path": "<dir>"}'
set -euo pipefail

dir="$(jq -r '.worktree_path' <<<"$(cat)")"
cd "$dir"
branch="$(git symbolic-ref --quiet --short HEAD || true)"
main="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"
cd "$main"

git worktree remove "$dir" >&2
if [[ -n "$branch" ]] && ! git branch -d "$branch" >&2 2>/dev/null; then
  echo "worktree-remove: kept branch $branch, which has unmerged commits" >&2
fi
