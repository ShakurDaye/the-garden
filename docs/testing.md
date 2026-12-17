# Testing and quality gates

| Layer | Tool | Location | What it covers |
|---|---|---|---|
| Unit | Node test runner | `tests/unit/` | Clean start (no fictional data in the app, empty stores), closed beta registration rules and invitations, Owner setup, Owner statistics, account deletion, real notifications; flag evaluation (environments, targeting, rollout, dependencies, override), changes/rollback/audit, permissions and staff grants, issue validation, submission rules, access rules, QA closure rule, notifications, Seed ownership and posting restrictions, per-account personal data and its migration, moderation permissions |
| Integration (database) | `psql` on Postgres 16 | `tests/integration/` | Migration + seed apply cleanly; RLS for issues/flags/private data/posting restrictions; QA trigger; append-only audit; no automated bans; duplicate Amen; staff grants (Owner only, grantable list only, never self); close and assign permissions; sign-up trigger and invitations, fail-closed registration, Owner-only public registration, tester pause, Owner statistics, Owner bootstrap |
| End-to-end | Playwright (Python) | `tests/e2e/` | Original 53 member-flow checks; the issue-reporting feature-flag demonstration; access control by role; dashboard flags and Owner access; environment isolation; persistence; logging independence; mobile/tablet layouts; security regressions (personal data per account, forged Seed and moderation actions, Owner-only rules); accessibility (axe-core, WCAG 2 A/AA, 15 screens plus the empty site, in light and dark); closed beta acceptance from an empty site |
| Static | ESLint, Prettier, TypeScript (`checkJs`, strict) | configs at the root | Undefined/unused names, import boundaries, formatting, types in config/lib/issue services |
| Registry | `scripts/check-registry.mjs` | — | Every feature's source, routes, flags, permissions, tables and tests exist |

Accessibility: `tests/e2e/test_accessibility.py` injects `node_modules/axe-core/axe.min.js`, so run `npm ci` first.

Fixtures: the app itself ships with no data. `tests/fixtures/` holds a fictional test world (accounts, members, Seeds, issues, circles, notifications, moderation items, invitation codes): `resetState()` loads it for unit tests, `cleanState()` gives the empty app, and `tests/e2e/conftest.py` puts it into each test browser's storage (the `clean_page` fixture and `make_page(clean=True)` start empty). Nothing in `src/` may import fixtures (`clean-start.test.js` checks). E2E tests sign in as fixture accounts through the real login form, against a local static server on a free port. Fonts are blocked so tests don't depend on the network.

## Running

```bash
npm ci
npm run check        # format, lint, types, registry, unit tests
npm run test:e2e     # needs: pip install pytest playwright && python -m playwright install chromium
npm run test:db      # needs Postgres 15+ and psql; set PGHOST/PGUSER/PGPASSWORD
```

## CI (`.github/workflows/ci.yml`)

On every pull request and on pushes to `main`: dependency install, format check, lint, type check, registry check, unit tests, `npm audit` (high severity), migration and RLS tests on a Postgres 16 service, and Playwright e2e tests including the accessibility checks (the e2e job runs `npm ci` for axe-core; screenshots uploaded as an artifact).

Not yet possible: production build validation (there is no build step until Next.js), integration tests against a real Supabase project (auth/storage), and visual regression tests.

Don't merge a pull request with a failing check, and don't report a test as passed unless it ran.
