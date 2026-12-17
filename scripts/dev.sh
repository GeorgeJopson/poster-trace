#!/usr/bin/env bash
# Runs the app with `netlify dev` in this checkout, and applies any pending
# migrations to its local database once the database is up. Extra args go to
# `netlify dev`.
# Usage: npm run dev [-- <netlify dev args>]
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
root="$(pwd -P)"

# The main checkout uses 3000 and 3001 from netlify.toml.
port=3000
args=("$@")

# Only a worktree's .git is a file. Unless given --port, serve a worktree at
# its own address, so it can run beside other checkouts: otherwise every
# checkout wants 3000 and 3001, and two apps on `localhost` share cookies, so
# logging in to one logs you out of the other. A name ending in .localhost is
# this machine. The ports come from the worktree's path, so its address stays
# the same between runs. Better Auth only accepts requests from
# BETTER_AUTH_URL, so it must match. Google sign-in only works on
# http://localhost:3000, in the main checkout.
if [[ -f .git && " $* " != *" --port "* && " $* " != *" --port="* ]]; then
  name="$(basename "$root" | tr '[:upper:]' '[:lower:]' | tr -c 'a-z0-9\n' '-')"
  read -r port target_port < <(node scripts/free-ports.mjs 2 "$root")
  url="http://$name.localhost:$port"
  export BETTER_AUTH_URL="$url" POSTER_TRACE_URL="$url"
  echo "dev.sh: this worktree's app is at $url (open it there, not on localhost)" >&2
  args+=(--port "$port" --target-port "$target_port" --command "next dev --port $target_port")
else
  for ((i = 1; i <= $#; i++)); do
    case "${!i}" in
      --port) j=$((i + 1)) && port="${!j}" ;;
      --port=*) port="${!i#--port=}" ;;
    esac
  done
fi

# `netlify dev` starts the database before its server accepts connections,
# so wait for that, then apply migrations. `exec` below keeps this script's
# PID, so the loop gives up if the server exits first.
(
  while kill -0 $$ 2>/dev/null; do
    code=0
    curl -s -o /dev/null --connect-timeout 1 --max-time 1 "http://localhost:$port" || code=$?
    if [[ $code != 7 ]]; then
      echo "dev.sh: applying migrations to the local database" >&2
      bash scripts/netlify.sh database migrations apply ||
        echo "dev.sh: migrations failed; run \`npm run db:migrate\`" >&2
      break
    fi
    sleep 2
  done
) &

exec bash scripts/netlify.sh dev "${args[@]}"
