# Worktrees run only the quick checks

Git worktrees are for light parallel work. An agent makes a change or investigates something, then runs the lint, the typecheck and the unit tests (`npm run check:quick`). It doesn't run anything that needs a server, a database or Docker: `netlify dev`, `seed`, the `db:*` scripts, `test:db` or `test:e2e`. Those run in an isolated environment instead (#165).

Worktrees are Claude Code's own, nested in `.claude/worktrees/`. They need no install, because Node finds the main checkout's `node_modules` in a parent folder. Claude Code removes a clean one, and its branch, right away. One with commits waits for its periodic sweep, so the launching session merges or rejects the branch and then removes it. `worktree.baseRef` is `"head"`, so a worktree starts from the launching session's committed `HEAD` rather than the remote's default branch, and an agent can build on unmerged work. `.worktreeinclude` copies `.env` into each worktree. Nesting is also why the server and database commands are off limits: the Netlify CLI looks for the project root in the folders above a worktree, so in one nested in the main checkout it would use, and `db:reset` would wipe, the main checkout's local database. The npm scripts that touch a database fail fast in a worktree.

## Considered Options

- **Give each worktree a full environment.** Tried and dropped (#124, #166). We created worktrees outside the main checkout with `WorktreeCreate`/`WorktreeRemove` hooks, so each had its own Netlify database and Blobs, and the test scripts picked free ports. Testing found sixteen problems:
  - `test:db` could drop another checkout's development database.
  - `WorktreeRemove` never ran for subagents, so each one left a worktree of about 1.4 GB behind.
  - A stale database address could make `db:reset` reset someone else's database.
  - Cookies on `localhost` ignore the port, so signing in on one checkout signed you out of the others.
  - Running a worktree's dev server on other ports took five settings at once.

  The host shares too much (ports, cookies, Docker, the Netlify CLI's state files) to isolate safely by hand.

## Consequences

- An agent in a worktree can't run `npm run check`. After merging an agent's branch, the session that launched the agent runs `npm run check` in the main checkout, before pushing.
- An agent that changes dependencies runs `npm ci` in its worktree, so its tests don't use the main checkout's older `node_modules`.
