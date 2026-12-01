# Service tests run against PGlite, not fake repositories

Application service tests use the real Drizzle repositories and lookups, backed by PGlite (Postgres compiled to WASM, running in the test process) with every migration applied. They no longer use hand-written in-memory fakes. Each fake had to copy its Drizzle counterpart's behaviour (copy-on-save, all-or-nothing writes, ownership checks, ordering), and a fake that drifted let use cases pass in tests that would fail in production. `InMemoryCampaignRepository` even needed its own test suite to keep it honest. Every change to a repository meant changing its fake too.

Only the database fakes are gone. Better Auth (`FakeSessionProvider`, `FakeAccountGateway`) and Netlify Blobs (`FakeBlobStore`, `InMemoryScanTargetCopy`) are still faked, because PGlite doesn't stand in for them.

The `*.db.test.ts` suite still runs against a real Postgres in Docker (`npm run test:db`) and remains the authority on Postgres behaviour. PGlite runs in `npm test` with no Docker, so the service tests stay as quick to run as before.

## Considered Options

- **Keep the fakes.** Rejected: they drift, and maintaining them costs more than the speed they buy.
- **Run service tests against Docker Postgres.** Rejected: every `npm test` would need Docker and a shared database run one file at a time.
- **pg-mem.** Rejected: it emulates Postgres rather than running it, so it misses real SQL behaviour.

## Consequences

- `Db` is typed as Drizzle's general `PgAsyncDatabase`, so both the Netlify client and the PGlite client fit.
- Tests set up data through the app's real write paths. Scans are the exception: only the scan-redirect edge function records them, so tests insert them directly.
- `campaign.created_at` is set by the database's `now()`, which fake timers can't change. Tests that need a fixed creation time overwrite it with a direct update.
- PGlite's clock has millisecond resolution, so rows written within the same millisecond tie on `created_at`, whether stamped by `now()` or `clock_timestamp()`. Tests that check creation order (of campaigns, or of designs added in one save) must set the times explicitly.
- Service tests also exercise the repositories' SQL, which overlaps with the `*.db.test.ts` suite. That overlap is accepted.
