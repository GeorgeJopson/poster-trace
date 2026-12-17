#!/usr/bin/env bash
# Runs the repository tests against a throwaway Postgres in Docker, removing
# the container afterwards, even if the tests fail. Extra args go to Vitest,
# so npm run test:coverage uses it to add the unit tests and coverage.
# Usage: npm run test:db [-- <vitest args>]
# If TEST_DATABASE_URL is already set, uses that database instead of Docker.
set -euo pipefail

if [[ -n "${TEST_DATABASE_URL:-}" ]]; then
  exec npx vitest run --project db "$@"
fi

# Each run gets its own container and a port Docker picks, so several
# checkouts (e.g. git worktrees) can run this at the same time. The container
# runs with --rm, and the trap removes it however the script exits.
container="poster-trace-test-db-$$-$RANDOM"
trap 'docker rm -f "$container" >/dev/null 2>&1 || true' EXIT

docker run -d --rm --name "$container" -e POSTGRES_PASSWORD=postgres \
  -p 127.0.0.1::5432 postgres:17-alpine >/dev/null
port="$(docker port "$container" 5432/tcp | head -n 1 | sed 's/.*://')"

# The server restarts once during first-time init, so check over TCP, which
# only succeeds once the final server is up.
for _ in $(seq 1 60); do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

TEST_DATABASE_URL="postgres://postgres:postgres@localhost:$port/postgres" \
  npx vitest run --project db "$@"
