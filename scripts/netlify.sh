#!/usr/bin/env bash
# Runs the Netlify CLI on this checkout, even if it's a git worktree inside
# another one. Use it instead of `netlify` for anything that touches the local
# database or runs the app: in such a worktree, plain `netlify` uses the main
# checkout's database and functions.
# Usage: scripts/netlify.sh <netlify args>
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
root="$(pwd -P)"

# Only a worktree's .git is a file.
if [[ -f .git ]]; then
  # The CLI also searches the folders above for .netlify/state.json, and the
  # main checkout's holds the address of its running database. So give this
  # worktree its own, copying only siteId: the Netlify project the repo is
  # linked to, which local blobs are stored under.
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

  export NETLIFY_WORKTREE_ROOT="$root"
  export NODE_OPTIONS="${NODE_OPTIONS:-} --import \"$root/scripts/netlify-worktree-root.mjs\""

  # `dev` without --port: serve this worktree at its own address, so it can
  # run beside other checkouts. Without this, every checkout wants 3000 and
  # 3001, and two apps on `localhost` share cookies, so logging in to one
  # logs you out of the other. A name ending in .localhost is this machine.
  # Better Auth only accepts requests from BETTER_AUTH_URL, so it must match.
  # Google sign-in only works on http://localhost:3000, the main checkout.
  if [[ "${1:-}" == dev && " $* " != *" --port "* && " $* " != *" --port="* ]]; then
    name="$(basename "$root" | tr '[:upper:]' '[:lower:]' | tr -c 'a-z0-9\n' '-')"
    read -r port target_port < <(node scripts/free-ports.mjs 2)
    url="http://$name.localhost:$port"
    export BETTER_AUTH_URL="$url" POSTER_TRACE_URL="$url"
    echo "netlify.sh: this worktree's app is at $url (open it there, not on localhost)" >&2
    set -- "$@" --port "$port" --target-port "$target_port" --command "next dev --port $target_port"
  fi
fi

exec netlify "$@"
