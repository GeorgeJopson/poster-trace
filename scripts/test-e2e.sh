#!/usr/bin/env bash
# Runs the end-to-end tests against this checkout's own local database and
# its own `netlify dev`, so several checkouts (e.g. git worktrees) can run
# them at the same time without affecting each other. Extra args go to
# Playwright.
# Usage: npm run test:e2e [-- <playwright args>]
set -euo pipefail

# The Netlify CLI finds its state by searching up from the current folder for
# .netlify/state.json. Our worktrees live inside the main checkout
# (.claude/worktrees/<name>/) and .netlify/ is gitignored, so a new worktree
# has none, and the CLI would find the main checkout's file instead. While a
# `netlify dev` runs there, that file holds its database's address
# (dbConnectionString), and `db:reset` below would wipe that database.
#
# So give this checkout its own state file. It copies only siteId, which
# names the Netlify project the repo is linked to and is the same for every
# checkout. Local blobs are stored under it.
if [[ ! -f .netlify/state.json ]]; then
  main_checkout="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"
  mkdir -p .netlify
  node -e '
    const fs = require("node:fs");
    let siteId;
    try {
      ({ siteId } = JSON.parse(fs.readFileSync(process.argv[1], "utf8")));
    } catch {}
    fs.writeFileSync(".netlify/state.json", JSON.stringify(siteId ? { siteId } : {}, null, "\t") + "\n");
  ' "$main_checkout/.netlify/state.json"
fi

# Pick two ports that are free right now for `netlify dev` and the Next.js
# server behind it, instead of the fixed 3000 and 3001 in netlify.toml, so
# this run never collides with, or reuses, another checkout's server.
# playwright.config.ts reads them.
read -r E2E_PORT E2E_TARGET_PORT < <(node -e '
  const net = require("node:net");
  const listen = () =>
    new Promise((resolve) => {
      const server = net.createServer().listen(0, () => resolve(server));
    });
  Promise.all([listen(), listen()]).then((servers) => {
    console.log(servers.map((s) => s.address().port).join(" "));
    servers.forEach((s) => s.close());
  });
')
export E2E_PORT E2E_TARGET_PORT

npm run db:reset
npx playwright test "$@"
