# Poster Trace

A [Next.js](https://nextjs.org) app using Netlify Database (Postgres) through
[Drizzle ORM](https://orm.drizzle.team), with email/password and Google sign-in via
[Better Auth](https://www.better-auth.com).

## Setting up a development server

1. Install [Node.js 24](https://nodejs.org) and the Netlify CLI (v26 or
   later), then log in:

   ```bash
   npm install -g netlify-cli
   netlify login
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file in the project root:

   ```
   BETTER_AUTH_URL=http://localhost:3000
   POSTER_TRACE_URL=http://localhost:3000
   BETTER_AUTH_SECRET=<any long random string, e.g. from `openssl rand -base64 32`>
   GOOGLE_CLIENT_ID=<Google OAuth client ID>
   GOOGLE_CLIENT_SECRET=<Google OAuth client secret>
   RESEND_KEY=<Resend API key>
   EMAIL_FROM=<optional sender, e.g. Poster Trace <noreply@example.com>>
   NEXT_PUBLIC_CARTO_BASEMAP_KEY=<CARTO basemap key>
   ```

   The Google OAuth client must list
   `http://localhost:3000/api/auth/callback/google` as an authorised redirect
   URI. Don't set `NETLIFY_DB_URL`: `netlify dev` provides it. See
   [Email](#email) for `RESEND_KEY` and `EMAIL_FROM`.

4. Start the dev server, which also starts a local database:

   ```bash
   netlify dev
   ```

5. In a second terminal, create the tables and (optionally) add sample data:

   ```bash
   npm run db:migrate
   npm run seed
   ```

6. Open [http://localhost:3000](http://localhost:3000) and log in. If you
   seeded the database, log in as `test@example.com` with password
   `password123` to see the sample campaigns on `/dashboard`.

`netlify dev` serves the app on port 3000 and runs Next.js on 3001 behind it
(see `[dev]` in `netlify.toml`). Use `netlify dev`, not `npm run dev`: plain
`next dev` has no database. Local data persists between runs; re-run
`npm run db:migrate` after pulling new migrations.

## Project layout

The app follows a four-layer Domain Driven Design architecture (see
[ADR-0001](docs/adr/0001-four-layer-ddd-architecture.md); the other decisions
are in [docs/adr/](docs/adr/), the rules in [CODING_STANDARDS.md](CODING_STANDARDS.md)
and the domain language in [GLOSSARY.md](GLOSSARY.md)):

| Folder               | Alias                  | Layer                                                                              |
| -------------------- | ---------------------- | ---------------------------------------------------------------------------------- |
| `src/`               | `@/*`                  | Presentation: Next.js routes and components                                        |
| `application/`       | `@application/*`       | Use cases (services), DTOs, form validation, and ports for the session and account |
| `clientApplication/` | `@clientApplication/*` | Browser-side use cases: auth requests and session hooks                            |
| `domain/`            | `@domain/*`            | Entities, value objects, business rules and repository interfaces                  |
| `infrastructure/`    | `@infrastructure/*`    | Drizzle, Netlify Blobs, Better Auth and Resend                                     |
| `di/`                | `@di/*`                | The composition root, wiring infrastructure to the interfaces                      |

```
presentation ──► application ──► domain ◄── infrastructure
```

Pages, layouts and Server Actions get services from `@di/container` and call
them through `withSignInRedirect`. ESLint enforces which layer may import
which (`npm run lint`).

## Tests

```bash
npm test                 # domain, application and infrastructure unit tests
npm run test:db          # repository tests against a throwaway Postgres (below)
npm run test:e2e         # end-to-end tests with Playwright
npm run test:all         # all of the above, stopping at the first failure
```

`npm run test:db` starts a Postgres container in Docker, on a free port
Docker picks, applies every migration from the baseline up, runs the tests
and removes the container, even if they fail. Each run gets its own
container, so several checkouts can run it at once. To use another database instead, set
`TEST_DATABASE_URL` (it must be on localhost, and its schema is dropped and
recreated):

```bash
TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/test npm run test:db
```

`npm run test:e2e` resets this checkout's local development database
(`npm run db:reset`), which deletes its data, then runs the tests against a
`netlify dev` of their own, started on free ports rather than 3000 and 3001.
They never reuse a server that's already running, which could belong to
another checkout:

```bash
npx playwright install chromium   # once
npm run test:e2e
```

They sign up their own users, and don't cover Google sign-in or the content
of the password reset email.

Separate checkouts, such as git worktrees, can run `npm run test:all` at the
same time. See [Several checkouts at once](#several-checkouts-at-once).

### Coverage and mutation testing

```bash
npm run test:coverage        # npm test and npm run test:db together, with coverage
npm run test:mutation        # Stryker on domain/ and application/, changed code only
npm run test:mutation:full   # the same, re-testing everything
```

`npm run test:coverage` needs Docker (or `TEST_DATABASE_URL`), like
`npm run test:db`. It prints a coverage table and writes an HTML report to
`coverage/`. It fails if any directory's coverage drops below its threshold in
`vitest.config.mts`. `src/` and `di/` have no threshold yet, because their
tests don't exist yet.

`npm run test:mutation` changes the code in small ways (mutants) and checks
that some unit test fails for each. It writes a report to
`reports/mutation/mutation.html` and fails if the mutation score drops below
`thresholds.break` in `stryker.config.json`. It only re-tests what changed
since the last run; `npm run test:mutation:full` re-tests everything.

CI runs both and fails the build below either threshold. The thresholds are
set at today's scores so they can't regress. When you close a gap, raise them
in the same PR. The aim is 100% for `domain/` and `application/`.

## Several checkouts at once

Separate checkouts, such as git worktrees, can run the tests and the app at
the same time: each uses its own ports, its own Docker container and its own
local database.

A new worktree needs two things before anything else:

- **Its own `.env`**, because gitignored files aren't shared. Claude Code
  copies the main checkout's into worktrees it creates (see
  `.worktreeinclude`); after a plain `git worktree add`, copy it yourself.
  Keep only local development values in it, never production secrets.
- **`npm ci`**, which also installs the git hooks into `.husky/_`. Until it
  has run, commits in the worktree skip the pre-commit checks without
  warning.

In a worktree, run the Netlify CLI as `scripts/netlify.sh` instead of
`netlify`. The npm scripts already do. The CLI doesn't recognise git
worktrees, so in one inside the main checkout, such as those Claude Code
creates under `.claude/worktrees/`, plain `netlify` uses the main checkout's
functions, migrations and database, and `netlify database reset` wipes it.

To run the app in more than one checkout, give each its own ports and its own
hostname. For example, in one checkout:

```bash
BETTER_AUTH_URL=http://a.localhost:4100 POSTER_TRACE_URL=http://a.localhost:4100 \
  scripts/netlify.sh dev --port 4100 --target-port 4101 --command "next dev --port 4101"
```

then open <http://a.localhost:4100>. In the next, use `b.localhost` and ports
4200 and 4201, and so on. Without the flags, every checkout tries to use 3000
and 3001. Any name ending in `.localhost` points at your own machine.
Browsers share cookies between ports, so two apps both on `localhost` keep
replacing each other's session cookie, and logging in to one logs you out of
the other. Open each app at exactly its `BETTER_AUTH_URL`, because Better
Auth rejects requests from any other origin. Google sign-in only works on
<http://localhost:3000>, the address registered with Google.

`npm run test:e2e` picks its own free ports and needs none of this. Running it
in a checkout where you're also running `netlify dev` still resets that
checkout's database, which the two share.

## Local database

`netlify dev` runs a local Postgres database and sets `NETLIFY_DB_URL` for
the app, so there's no connection string to configure.

The schema lives in `infrastructure/db/schema.ts`. After changing it, generate a
migration and apply it locally:

```bash
npm run db:generate      # writes netlify/database/migrations/<timestamp>_<name>/
npm run db:migrate
```

Commit the generated migration; Netlify applies it on deploy. Never edit or
delete a migration that has been deployed, and never run `drizzle-kit push`
or `drizzle-kit migrate` against a Netlify-hosted database.

`npm run db:reset` wipes the local database and re-applies every migration.

## Authentication

Users sign up at `/sign-up` and log in at `/log-in`, with either an email
and password or Google OAuth. Signing in with Google for the first time
creates the account, so both pages offer it. There's no email verification
yet. Poster campaigns are owned by the user who created them, so `/dashboard`
always requires signing in.

Users can reset their password from `/password-reset`, linked from the log-in
and account pages. Better Auth emails a link (sent with Resend, see
[Email](#email)) that works once and expires after 1 hour. It leads to
`/password-reset/authorized`, where the user chooses a new password. A reset
signs the account out everywhere. If the account only used Google before, the
reset adds an email and password login, so the user can log in either way.

`npm run seed` assigns its campaigns to the test account `test@example.com`
(password `password123`), creating it if needed and resetting its password.

## Email

Emails are sent with [Resend](https://resend.com) from
`infrastructure/email/`, using templates built with
[React Email](https://react.email) in `infrastructure/email/templates/`.

- `RESEND_KEY` is the Resend API key.
- `EMAIL_FROM` is the sender address, e.g.
  `Poster Trace <noreply@<verified-domain>>`. In development, if it isn't set,
  emails come from `Poster Trace <onboarding@resend.dev>`, which Resend only
  delivers to the Resend account's own address. Production builds (including
  deploy previews) require it.

If either is missing, password reset requests fail with an error instead of
appearing to send an email.

To preview the templates in a browser, run:

```bash
npm run email:dev
```

## Deployment

The site is hosted on Netlify (configured in `netlify.toml`). Netlify detects
Next.js and applies its adapter automatically. Netlify Database is provisioned
automatically and applies pending migrations from
`netlify/database/migrations/` on every deploy. Deploy previews get their own
database branch, copied from production when the preview is created. Because
that copy includes production data, don't share preview links publicly.

Set these environment variables in the Netlify UI (Site configuration →
Environment variables), scoped to the Builds and Functions:

- `BETTER_AUTH_URL` — public site URL, e.g. `https://www.postertrace.app`
- `POSTER_TRACE_URL` — the production site URL, e.g.
  `https://www.postertrace.app`. Posters generated in production have QR codes
  that point to it. Posters generated on a deploy preview or branch deploy
  point to that deploy's own URL instead, because they only exist in its
  database branch, so their QR codes stop working once the deploy is deleted.
- `BETTER_AUTH_SECRET` — random secret for signing sessions
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — Google OAuth credentials
- `RESEND_KEY` — Resend API key, in every deploy context
- `EMAIL_FROM` — sender address on a domain verified in Resend, in every
  deploy context (see [Email](#email))
- `NEXT_PUBLIC_CARTO_BASEMAP_KEY` — CARTO basemap key for the analytics
  page's scan map (the Voyager basemap). It's sent from the browser, so
  anyone can see it; CARTO restricts it to Poster Trace's websites. It's
  inlined at build time, so changing it needs a redeploy. Keys are managed at
  https://carto.com/basemaps/apikey/. Poster Trace is on CARTO's
  non-commercial free tier; revisit that if it ever charges or shows ads.

The Google OAuth client must list
`<BETTER_AUTH_URL>/api/auth/callback/google` as an authorised redirect URI.

Google doesn't allow wildcard redirect URIs, so deploy previews and branch
deploys sign in through production using Better Auth's OAuth proxy plugin
(see `infrastructure/auth/betterAuth.ts`). For this to work, `BETTER_AUTH_URL` must be the
production URL in every context, and `BETTER_AUTH_SECRET` must be the same in
production and previews.

## Breakpoints

We use the following breakpoints in this project:

smallPhoneAndDown: `(max-width: calc(400 / 16 * 1rem))`

phoneAndDown: `(max-width: calc(600 / 16 * 1rem))`

tabletAndDown: `(max-width: calc(950 / 16 * 1rem))`

laptopAndDown: `(max-width: calc(1300 / 16 * 1rem))`
