# The Garden

**Plant Seeds. Grow Together.**
*Rooted in Christ. Growing Together in Faith.*

> "I planted, Apollos watered, but God gave the growth." — 1 Corinthians 3:6 (ESV)

The Garden is a Christian social media and discipleship platform: a Scripture-first home, journeys for New Believers and Disciples of Christ, a feed of Seeds with Amen, Replies and Share a Seed, a private Prayer Closet, Fellowship Circles, community moderation, and website issue reporting with feature-flag control.

**Live preview:** https://shakurdaye.github.io/the-garden/

> **This is an interactive preview.** Sign-in, data, moderation, roles and feature flags are simulated in your browser. Nothing is shared between visitors, and the preview is not secure. Don't enter real passwords or personal information.

## Demo accounts

Password for all of them: `Garden123!` (or use the one-click buttons on the Log in page).

| Username | Role | Use it to try |
|---|---|---|
| `gardenowner` | Owner | Everything: Feature Management in every environment, Issue Management, Audit Logs, authorizing staff |
| `devlena` | Developer | Feature Management (Development, QA and Staging; Production only if the Owner authorizes), investigating issues, error logs |
| `joyadmin` | Administrator | Issue triage, assignment, QA and closing; moderation. No access to Feature Management |
| `calebmod` | Moderator | Moderation queue (no Issue Management) |
| `hannah` | Member, Disciple of Christ | Report an Issue, My Reported Issues |
| `newleaf` | Member, New Believer | New Believer dashboard |

### Feature-flag demonstration

1. Log in as **gardenowner** and open **Feature Management**.
2. Switch off **Website Issue Reporting**, giving a reason (optionally link GRD-0001).
3. Log in as **hannah** and open **Help & Support** (the question mark below Settings): Report an Issue is gone from the menu, and `#report-issue` shows "Feature unavailable" with the alternative support and security contacts.
4. Back as the Owner, **Issue Management** still lists every existing report, with attachments and QA records intact.
5. Switch reporting back on, and Hannah's button and form return.
6. Switch off **Issue Attachments**: text-only reports still work.
7. **Audit Logs → Feature flags** shows every change, who made it, why, and the linked issue.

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
src/content/            Fictional demo data and Scripture (KJV)
src/styles/             CSS
supabase/               Production migration and reference seed
tests/                  unit/, integration/, e2e/, fixtures/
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
- [Technical debt](docs/technical-debt.md)
- [Standards for contributors and AI assistants](CLAUDE.md)
- [Changelog](docs/CHANGELOG.md)

## Known limitations

- Everything is simulated in the browser (see the note at the top). Roles and flags can be changed by anyone with developer tools.
- Issue attachments: only images under 1.5 MB keep their content in the preview; other files keep their name and size only.
- External bug tracker integration is not implemented (its flag stays off).
- Lessons, devotionals, study libraries and Fellowship Circles are placeholders.
- Scripture uses the King James Version (public domain). A licensed modern translation is still to be chosen.
- Feed, profiles, settings, prayer and circles haven't yet been moved to the service pattern used by issue reporting, Seeds and moderation. See [docs/technical-debt.md](docs/technical-debt.md).

## Scripture

Scripture quotations are from the King James Version (public domain), except the foundational verse, which is from the ESV.
