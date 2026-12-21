<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

In the main checkout, run `npm run check` before finishing a change. In a worktree, run `npm run check:quick` and follow the worktree procedure.

## Worktrees

Worktrees (`.claude/worktrees/<name>`) run only the quick checks (ADR-0024). Don't run `netlify dev` in one: it would use the main checkout's database.

- **Base:** a worktree starts from the launching session's committed `HEAD` (`worktree.baseRef` in `.claude/settings.json`), so commit before launching an agent that needs your changes.
- **Change:** commit on the `worktree-<name>` branch and stop. Claude Code removes only clean worktrees right away, so the launching session merges or rejects the branch, then runs `git worktree remove` and deletes the branch (`git branch -d`, or `-D` if rejected). After a merge, it runs `npm run check` in the main checkout before pushing.
- **Investigation:** report back without committing; the worktree is discarded.
- **Dependencies:** after changing `package.json` or `package-lock.json`, run `npm ci` in the worktree.
- **Stashes** are shared across worktrees: keep work in commits.
