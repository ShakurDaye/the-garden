# The Garden

**Plant Seeds. Grow Together.**
*Rooted in Christ. Growing Together in Faith.*

> "I planted, Apollos watered, but God gave the growth." — 1 Corinthians 3:6 (ESV)

The Garden is a Christian social media and discipleship platform: a Scripture-first home, journeys for New Believers and Disciples of Christ, a feed of Seeds with Amen, Replies and Share a Seed, a private Prayer Closet, Fellowship Circles, community moderation, and website issue reporting with feature-flag control.

**Live preview:** https://shakurdaye.github.io/the-garden/

> **Status: preparing for a closed beta.** The site starts empty: there are no demo accounts or sample content. Until the database is connected (see [docs/beta-launch.md](docs/beta-launch.md)), everything is stored only in your own browser, nothing is shared between visitors, and it is not secure. Don't enter real passwords or personal information yet.

## Getting started (local preview)

There is no guest access: everyone creates an account or logs in. Choosing New Believer or Disciple of Christ on the landing page carries into registration and is saved with the account.


1. Open the site at `#owner-setup` (for example `https://shakurdaye.github.io/the-garden/#owner-setup`) to set up the Owner account. It works only while no Owner exists and is not linked from public pages; you choose your own password.
2. In the **Owner Control Center**, create an invitation and open its link in another browser (or a private window) to register as a tester. Registration is invitation-only while **Closed Beta Mode** is on.
3. Everything you then see (Seeds, Amens, connections, issues, statistics) is what you created.

Registration rules: **New User Registration** off blocks everyone; **Closed Beta Mode** on requires an invitation; turning Closed Beta Mode off also turns registration off, and only the Owner can open public registration. Testers get Member permissions.

## Technology

| | Preview (now) | Production (Phase 3) |
|---|---|---|
| UI | Native ES modules, HTML/CSS, no build step | Next.js, React, TypeScript, Tailwind CSS |
| Data | Browser storage (`src/lib/store.js`) | Supabase / PostgreSQL (`supabase/migrations`) |
| Auth | Simulated | Supabase Auth |
| Hosting | GitHub Pages | To be decided |
| Tests | Node test runner, Playwright, Postgres | Same, plus Next.js build |

Why the preview isn't Next.js yet: see [docs/architecture.md](docs/architecture.md).

## Project structure

```
index.html              Page shell
src/main.js             Boot, hash routing, error logging
src/app/                Router, route guard wiring, event handling, registry
src/config/             Branding, feature flags, permissions, routes, environments, feature registry
src/lib/                Store, flag service, authorization, audit, logger, errors, validation
src/features/<name>/    One folder per feature (views, services, schemas, repositories)
src/components/         Shared UI, layout, navigation, icons, branding
src/content/            Approved platform content (lessons, devotionals) and Scripture (KJV)
src/styles/             CSS
supabase/               Production migration and reference seed
tests/                  unit/, integration/, e2e/, fixtures/ (fictional test data, never loaded by the app)
scripts/                Registry check and doc generation
docs/                   Architecture, flags, permissions, database, workflow, testing, deployment, security, changelog, feature registry
```

## Run locally

ES modules need a web server (opening `index.html` from disk won't work):

```bash
python3 -m http.server 8080    # or: npm start
# open http://localhost:8080
```

## Install, check and test

```bash
npm ci
npm run check            # Prettier, ESLint, TypeScript, feature registry, unit tests
pip install pytest playwright && python -m playwright install chromium
npm run test:e2e         # browser tests, including accessibility (axe-core)
npm run test:db          # migration + RLS tests (needs Postgres 15+, psql, PG* env vars)
```

See [docs/testing.md](docs/testing.md). CI runs all of these on every pull request.

## Build

The preview has no build step. Production builds will arrive with Next.js in Phase 3 (`next build`).

## Environment variables

None are needed for the preview. Phase 3 uses the variables listed in [`.env.example`](.env.example). Never commit real values.

## Database setup (Phase 3)

```bash
supabase db reset        # applies supabase/migrations and supabase/seed.sql locally
```

Each environment (development, QA, staging, production) needs its own database and `app.environment` setting. See [docs/database-schema.md](docs/database-schema.md).

## Deployment

Merging to `main` redeploys GitHub Pages. Branching, commit and release rules are in [docs/deployment.md](docs/deployment.md).

## Documentation

- [Architecture](docs/architecture.md)
- [Feature registry](docs/feature-registry.md): where every feature's code, routes, flags, tables and tests live
- [Feature flags](docs/feature-flags.md)
- [Roles and permissions](docs/permissions.md)
- [Database schema](docs/database-schema.md)
- [Issue workflow](docs/issue-management.md)
- [Testing](docs/testing.md)
- [Deployment and environments](docs/deployment.md)
- [Security](docs/security.md)
- [Closed beta launch guide](docs/beta-launch.md)
- [Demonstration data cleanup](docs/data-cleanup.md)
- [Owner statistics definitions](docs/owner-analytics.md)
- [Technical debt](docs/technical-debt.md)
- [Standards for contributors and AI assistants](CLAUDE.md)
- [Changelog](docs/CHANGELOG.md)

## Known limitations

- Everything is stored in the browser until the database is connected (see the note at the top). Roles and flags can be changed by anyone with developer tools.
- Owner Control Center: User Management, Staff Management, Emergency Controls and Maintenance Mode are not built yet.
- Fellowship Circles can't be created yet, so the page shows its empty state.
- Issue attachments: only images under 1.5 MB keep their content in the preview; other files keep their name and size only.
- External bug tracker integration is not implemented (its flag stays off).
- Lessons, devotionals and daily encouragement are awaiting your approval; study libraries are placeholders.
- Scripture uses the King James Version (public domain). A licensed modern translation is still to be chosen.
- Feed, profiles, settings, prayer and circles haven't yet been moved to the service pattern used by issue reporting, Seeds and moderation. See [docs/technical-debt.md](docs/technical-debt.md).

## Scripture

Scripture quotations are from the King James Version (public domain), except the foundational verse, which is from the ESV.
