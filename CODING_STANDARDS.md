# Coding Standards

Rules for review. Lint already enforces which layer may import which, that each `.tsx` file holds one component, and the component folder layout (`eslint.config.mjs`, `stylelint.config.mjs`), so this file covers only what lint can't catch. The layers and the reasons behind them are in `docs/adr/`. Use the domain words from `GLOSSARY.md`.

| Layer              | Folder               |
| ------------------ | -------------------- |
| Presentation       | `src/`               |
| Application        | `application/`       |
| Client application | `clientApplication/` |
| Domain             | `domain/`            |
| Infrastructure     | `infrastructure/`    |
| Composition root   | `di/`                |

## Domain

- **Browser-safe.** Domain files never import `server-only`, because the value objects' rules also run in forms.
- **Value objects** are immutable classes with a private constructor and a static factory that validates and throws `ValidationError`. The factory is the only way to check a value. `ValidationError` messages are shown to users, so write them for users.
- **Ids** are branded strings. `as XxxId` appears only inside that id's own `generate` / `from` / `parse`. Ids that come from URLs go through `parse`, which returns `null` for anything that isn't a UUID.
- **Entities** have two factories. `create` builds a new entity and generates its id. `restore` rebuilds a stored entity and generates nothing; only repositories call it. `Poster`'s `create` is called `generate`, the glossary's word for making posters.
- **Repositories** take and return entities, never Drizzle rows. They store the ids the domain generated, never read the session, and take an explicit `ownerId` for owner-facing reads (see ADR-0005).
- **Aggregate changes are persisted with `save`**, which writes the whole aggregate: `CampaignRepository.save` (see ADR-0012) and `PosterRepository.save` (see ADR-0018). A new mutation needs no repository method.

## Application

- **Owner-facing use cases call `requireUserId` first**, before any validation, id parsing or repository call. A signed-out request must get `NotAuthenticatedError` whatever its input.
- **Use cases return plain, serialisable DTOs**, never entities. Class instances can't cross from Server to Client Components.
- **Server-only.** Every `services/` file imports `server-only`. `dto/` (types only), `validation/` (pure functions) and `files/` (reading uploaded files, shared by services and forms) stay browser-safe and never import it.
- **Services call the domain factories directly**; the `validation/` functions are for forms only. Any check that needs the database or session belongs in a service and reaches the form through a Server Action.
- **Constructor injection.** A class never calls `new` on a dependency or imports a module-level singleton (Better Auth's `auth` is the one exception, see ADR-0002).

## Infrastructure

- **Nothing connects at import time.** `next build` imports these modules without credentials.

## Presentation

- **Every service call from a page, layout, `@pageNav` slot or Server Action goes through `withSignInRedirect`.** The layout guard isn't enough, because layouts don't re-render on client navigation and Server Actions don't run through them. The image route handler is an exception: it maps `NotAuthenticatedError` to a 404. Scans don't go through Next at all; the redirect is a Netlify Function (see ADR-0019, ADR-0020).
- **Services come from `@di/container` getters.** Client Components never call services; they get DTOs through props, or call Server Actions.
- **Forms validate through `@application/validation`**, not by calling domain factories. They may read domain constants such as `CampaignTarget.MAX_LENGTH` and `QrPlacement.RANGES`.
- **Client Components reach auth through `@clientApplication`.**
- **Per-request caching** (React `cache()`) lives in presentation, because services are process-wide singletons.
- **Component placement.** A component that could be used on more than one page lives in `src/components/<Name>/` (`Name.tsx`, `Name.module.css`, `index.ts`); one used by a single page lives in that route's `_components/`, and one used only inside another component lives in that component's `_components/`. Lint enforces this layout (`<Name>/<Name>.tsx` beside an `index.ts`, its CSS module `<Name>/<Name>.module.css`) and the imports it implies.
- **Small components.** When a component's JSX gets hard to take in at a glance, split it into named sub-components, each in its own folder under the parent's `_components/` (`Name.tsx`, `Name.module.css`, `index.ts`). A sub-component that another component needs moves up to the nearest `_components/` they share, or to `src/components/`.
- **Reuse.** A UI pattern that repeats, or is plainly generic (a numbered badge, a lifting button), becomes a shared component in `src/components` rather than inline markup.
- **CSS before JS for presentation.** Visual effects use CSS where the platform can do it, including new CSS features with a fallback for browsers that lack them, rather than values computed in JS and passed down as props.

## Ported code

- **Code ported from a prototype is reviewed as new code.** The prototype is a design reference, not an exemption: its shortcuts and hard-coded values are findings like any other.

## Tests

- **Test at the layer boundaries**, in `tests/<layer>/`. Construct the class under test directly, passing its constructor arguments yourself (service tests get theirs from the shared fixture below). Tests of other layers never use `di/`; only `tests/di/` imports the container, to test its own wiring.
- **Service tests use the real Drizzle repositories and lookups, on PGlite** (ADR-0023), through the shared fixture: `setUpServices()` in `tests/application/serviceFixture.ts` builds every service, repository and fake afresh before each test, with `alice` (signed in) and `bob` stored. Don't write in-memory fakes of the repositories or lookups; only Better Auth and Netlify Blobs are faked. Add set-up that several service tests need to the fixture rather than repeating it. Set data up through the services under test, or `tests/support/seeding.ts` for what they can't reach: users (Better Auth is faked), scans (only the edge function records them), `created_at` (stamped by the database), and a stored design when the test isn't about campaigns.
- **`tests/infrastructure/db/` is the authority on Postgres behaviour**: it runs against real Postgres (`npm run test:db`), so test each query's edge cases there.
- **Presentation is covered by end-to-end tests** in `tests/e2e/`. Find elements by role and label, not by CSS classes.
- **Pure helpers**, in `src/utils/` or beside the component that uses them, with logic worth checking on its own (e.g. `drawPosterPdf`, `scanSeries`) may also get unit tests in `tests/presentation/`.
- **Lint config** is tested in `tests/lint/`, by linting sample code with the repo's config.
