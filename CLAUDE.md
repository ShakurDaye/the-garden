# The Garden: engineering standards

Standing rules for anyone (people or AI assistants) changing this repository. They apply to every task unless the Owner (ShakurDaye) says otherwise in that task.

## What this project is

A Christian social media and discipleship platform ("Plant Seeds. Grow Together."). Today it ships as an **interactive preview**: native ES modules, no build step, all data in browser storage, served by GitHub Pages at https://shakurdaye.github.io/the-garden/. The production design (Next.js, TypeScript, Supabase/Postgres) lives in `supabase/` and `docs/architecture.md`.

## Architecture and file organization

- `src/main.js` boots the app. `src/app/` (router, runtime, registry, events) is the only layer that may import features; ESLint enforces this.
- One folder per feature in `src/features/<name>/`: `*.view.js` (templates and handlers), `*.service.js` (rules, permission and flag checks, writes), `*.schema.js`, `*.repository.js`.
- New or changed behaviour that writes data goes through a service. The service re-checks sign-in, permission, flags, ownership and account restrictions on every call. Views call services through `attempt()` in `src/components/ui/service-call.js`.
- Shared UI in `src/components/`; configuration in `src/config/`; cross-cutting services in `src/lib/`; fictional demo content and Scripture in `src/content/`.
- Personal data (prayers, goals, follows, saved Seeds, preferences, account status) is per account: use `mine()` / `userData(username)` from `src/lib/user-data.js`, never a top-level state field.
- Keep modules small and single-purpose. Define a constant once and import it.

## Coding conventions

- Prettier (single quotes, 120 columns) and ESLint must pass. TypeScript `checkJs` covers config, lib and services.
- Never silence a lint or type error to make a check pass; fix the cause.
- Escape every user-supplied value in templates with `esc()`.
- Event handlers are declared by the feature (`actions`, `forms`, `changes`, `inputs`, `keydowns`) and dispatched by `data-act`, `data-form`, `data-change`, `data-input`.

## Feature flags

- One flag service: `src/lib/feature-flags.js`. Definitions in `src/config/feature-flags.js`. No feature reads flag state any other way.
- Flags never grant permissions. New or unverified features ship with their flag off in Production.
- Every new flag belongs to a feature in `src/config/feature-registry.js`.

## Security and authorization

- One permission service: `can()` / `requirePermission()` in `src/lib/auth/permissions.js`; permissions and roles in `src/config/permissions.js`; view access in `src/config/routes.js`.
- Hiding a button is never the protection. Check again in the service (and in RLS for production).
- Feature Management is visible only to the Owner and Developers. Production flag changes need the Owner or an Owner-authorized Developer.
- Only the Owner grants staff permissions, never to themselves, and only from `GRANTABLE`.
- Prayer Closet, Saved Seeds and Bible studies have no staff access path.
- No real credentials anywhere, including `.env.example`. If a secret is found, report where it is without showing it and recommend rotating it.
- Demo data is fictional. Scripture is quoted from the KJV and never invented or altered.

## Database and migrations

- `supabase/migrations/0001_initial_schema.sql` has not been applied to any environment yet. Once it has been, never edit it: add a new numbered migration.
- Destructive changes (drops, type changes, data deletion) need the Owner's approval, a backup and a rollback plan.
- Every schema or policy change gets a test in `tests/integration/rls.test.sql`.

## Testing and regression

Before every commit run `npm run check`. Before declaring work done also run `npm run test:e2e` (includes axe-core accessibility) and, for database changes, `npm run test:db`. See `docs/testing.md`.

- Add a test with every fix (unit for rules, browser test for flows, database test for policies).
- Never report a test as passed unless it ran and passed. Never invent metrics.
- Keep accessibility at zero axe violations and text contrast at 4.5:1 or better in light and dark mode.

## Documentation

Update with each change: `README.md`, the relevant file in `docs/`, `docs/CHANGELOG.md`, `docs/technical-debt.md` when debt is added or paid, and the feature registry (`src/config/feature-registry.js`, then `npm run docs:registry` and `npm run registry:check`).

## Git workflow

- Never commit to `main` directly. Branch as `feature/…`, `bugfix/…`, `hotfix/…` or `refactor/…`.
- Small, focused commits: `type(scope): summary [GRD-0001]`.
- Do not push, open or merge pull requests, or deploy to Production without the Owner's approval. Never force-push or rewrite shared history. Never discard someone's uncommitted work.
- No unrelated features or redesigns inside a fix or cleanup.
