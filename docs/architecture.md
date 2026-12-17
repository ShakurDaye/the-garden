# Architecture

## Where the project stands

The Garden currently ships as an **interactive preview**: a static site of native ES modules with no build step, served by GitHub Pages and shown inside Claude. All data, sign-in, moderation and feature-flag evaluation are simulated in the browser.

The production application (Phase 3) will use **Next.js, React, TypeScript, Tailwind CSS and Supabase/PostgreSQL**. Its database schema, row-level security and reference data already exist in `supabase/`, and they are tested against real Postgres.

### Decision: modular preview now, Next.js in Phase 3

| Option | Why not now |
|---|---|
| Migrate the preview to Next.js today | Needs a build pipeline and a server. GitHub Pages and the Claude preview serve static files only, and there is no backend yet for server components to talk to. |
| Keep one large HTML file | Hard to find code, review changes or test logic. This was the main maintainability problem. |
| **Native ES modules arranged like the target app (chosen)** | No build step. Each module maps one-to-one to its future Next.js location, logic is unit-testable in Node, and moving to Next.js becomes a translation rather than a redesign. |

The 944-line single file was split mechanically into 35 modules by a script, with imports generated automatically and checked by ESLint. Every module was then verified by the original 53-check browser suite. No feature was rewritten.

## Layers

```
index.html                 Page shell: styles + <script type="module" src="src/main.js">
src/main.js                Boot: state, URL hash routing, global error logging
src/app/                   App layer (only layer allowed to import features)
  runtime.js               go(), render(), modals, hash sync (no view imports: avoids cycles)
  router.js                Route guard → view → error boundary
  registry.js              Collects every feature's views, actions, forms, modals
  events.js                One delegated listener per event type
src/config/                Static configuration (no runtime state)
  branding.js              Name, taglines, terminology (Seeds, Amen…), palette, limits
  feature-flags.js         Flag definitions and safe defaults
  permissions.js           Permission registry and role defaults
  routes.js                Every view's access rule (permission, flag, Owner access)
  environment.js           Environments, app version
  support.js               Protected security-report channel
  feature-registry.js      Where each feature lives, what guards it, how it's tested
src/lib/                   Cross-cutting services
  store.js                 State + persistence (the preview's stand-in for the database)
  feature-flags.js         THE flag service: evaluate, change, rollback, emergency override
  auth/permissions.js      THE authorization service: roleOf, can, requirePermission
  route-guard.js           Applies routes.js using the two services above
  audit.js                 Append-only audit log
  logger.js                Error logging with correlation IDs (independent of features)
  errors.js                AppError, AuthorizationError, FeatureUnavailableError, ValidationError…
  validation.js, dom.js, session.js, theme.js
src/features/<feature>/    One folder per feature (views, services, schemas, repositories)
src/components/            Shared UI: ui/, layout/ (two-column shell), navigation/ (nav items, Help & Support menu), icons/, branding/
src/content/               Fictional demo data and Scripture (KJV), kept apart from code
src/styles/                CSS by area
supabase/                  Production migration + reference seed
tests/unit|integration|e2e|fixtures
```

### Rules the code follows

- **Views never touch storage directly for new features.** Issue reporting and issue management go view → service → repository. The service checks authentication, permission and flags on every call, so calling it directly (`gardenPreviewApi` in the browser console) gets the same answer as using the UI.
- **Features never import the app layer.** ESLint's `no-restricted-imports` blocks it, which keeps the dependency graph acyclic. Views ask for a re-render through `runtime.js`.
- **One flag service, one permission service.** No feature reads flag state or role names on its own.
- **Flags never grant permissions.** Authentication, authorization and account restrictions are separate checks.
- **Errors become friendly messages plus a correlation ID.** Stack traces stay in the protected log.

### Known structural debt (carried over, refactor incrementally)

- Modules extracted from the original file (seeds, feed, profiles, settings, moderation) still update `S` directly instead of going through services and repositories. Each should get a service layer like issue reporting's when its Phase 3 backend is built.
- The moderation queue still uses a demo-only `modLog`; moderation actions are now also written to the audit log.
- `seeds.view.js` (≈390 lines) holds the card, composer and thread; split it when Seeds get a backend.

## Production mapping (Phase 3)

| Preview module | Next.js location |
|---|---|
| `src/config/*` | `src/config/*.ts` (unchanged shape) |
| `src/lib/feature-flags.js` | `src/lib/feature-flags/` server module reading `feature_flag_configs`; client gets evaluated results only |
| `src/lib/auth/permissions.js` | `src/lib/auth/permissions.ts` + Postgres `has_permission()` |
| `src/features/issue-reporting/issue-reporting.service.js` | `src/features/issue-reporting/server/issue-reporting.actions.ts` (server actions) |
| `src/features/issue-reporting/issue.repository.js` | `src/features/issue-reporting/server/issue-reporting.repository.ts` (Supabase client, `server-only`) |
| `src/features/issue-reporting/issue.schema.js` | `src/features/issue-reporting/schemas/issue-report.schema.ts` (Zod) |
| `*.view.js` | `src/features/*/components/*.tsx` |
| `config/routes.js` | `src/app/(member)/…`, `src/app/(admin)/admin/…` route groups; guards in `layout.tsx` and middleware |
| `lib/logger.js` | `src/lib/logging/` forwarding to `LOG_ENDPOINT` |
| `lib/store.js` | Supabase tables in `supabase/migrations/` |
