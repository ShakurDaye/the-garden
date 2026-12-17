# Testing and quality gates

| Layer | Tool | Location | What it covers |
|---|---|---|---|
| Unit | Node test runner | `tests/unit/` | Flag evaluation (environments, targeting, rollout, dependencies, override), changes/rollback/audit, permissions, issue validation, submission rules, access rules, QA closure rule, notifications |
| Integration (database) | `psql` on Postgres 16 | `tests/integration/` | Migration + seed apply cleanly; RLS for issues/flags/private data/posting restrictions; QA trigger; append-only audit; no automated bans; duplicate Amen |
| End-to-end | Playwright (Python) | `tests/e2e/` | Original 53 member-flow checks; the issue-reporting feature-flag demonstration; access control by role; dashboard flags and Owner access; environment isolation; persistence; logging independence; mobile/tablet layouts |
| Static | ESLint, Prettier, TypeScript (`checkJs`, strict) | configs at the root | Undefined/unused names, import boundaries, formatting, types in config/lib/issue services |
| Registry | `scripts/check-registry.mjs` | — | Every feature's source, routes, flags, permissions, tables and tests exist |

Fixtures: `tests/fixtures/state.js` (fictional accounts, clean state per test). E2E tests use the demo accounts through the real login form, against a local static server on a free port. Fonts are blocked so tests don't depend on the network.

## Running

```bash
npm ci
npm run check        # format, lint, types, registry, unit tests
npm run test:e2e     # needs: pip install pytest playwright && python -m playwright install chromium
npm run test:db      # needs Postgres 15+ and psql; set PGHOST/PGUSER/PGPASSWORD
```

## CI (`.github/workflows/ci.yml`)

On every pull request and on pushes to `main`: dependency install, format check, lint, type check, registry check, unit tests, `npm audit` (high severity), migration and RLS tests on a Postgres 16 service, and Playwright e2e tests (screenshots uploaded as an artifact).

Not yet possible: production build validation (there is no build step until Next.js), integration tests against a real Supabase project (auth/storage), and visual regression tests.

Don't merge a pull request with a failing check, and don't report a test as passed unless it ran.
