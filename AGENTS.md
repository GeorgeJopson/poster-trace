<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

In the main checkout, run `npm run check` before finishing a change.

## Worktrees

In a worktree (`.claude/worktrees/<name>`), run `npm run check:quick` instead (ADR-0024). Don't run `netlify dev` in one: it would use the main checkout's database.

- Commit on the `worktree-<name>` branch and stop.
- After changing `package.json` or `package-lock.json`, run `npm ci` in the worktree.
- Stashes are shared across worktrees: keep work in commits.

**Launching a worktree agent:** commit first, since the worktree starts from your committed `HEAD`. Afterwards, merge or reject its branch, remove the worktree and delete the branch, then run `npm run check` before pushing.
