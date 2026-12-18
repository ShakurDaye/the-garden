# Technical debt and audit findings

Audit for the `refactor/codebase-cleanup` sprint (2026-12-17), against `main` at `6f245ab`. Severity: **Critical** (privacy, data loss or security bypass), **High** (missing enforcement), **Medium** (maintainability or accessibility), **Low** (tidiness). The status column is updated as fixes land.

## Baseline (before any change)

| Check | Result |
|---|---|
| Prettier, ESLint, TypeScript (`checkJs`, strict), registry check | Pass |
| Unit tests | 40 / 40 pass |
| Database tests (Postgres 16) | 13 scenarios pass |
| Browser tests (Playwright) | 12 / 12 pass |
| `npm audit` | 0 vulnerabilities |
| Secret scan (working tree and full Git history) | None found; only `.env.example` (placeholders) is tracked |
| Script-injection probe (15 input surfaces, member and Owner views) | No injection |
| Build | No build step in the preview (static ES modules) |
| Size | 64 JS modules, 6,341 JS lines, 2,281 CSS lines, 342 KB served unminified |
| Speed (median, Chromium) | Amen click re-render 3.3 ms; view changes render within one frame; DOMContentLoaded 422 ms locally (69 module requests) |
| Accessibility (axe-core, 26 page checks, light and dark) | 5 rule types failing: color-contrast (serious), svg-img-alt (serious), landmark-one-main, region, heading-order |

## Findings

| ID | Severity | Finding | Affected files | Fix | Status |
|---|---|---|---|---|---|
| C-1 | Critical | Personal data was stored once per browser, not per account. Any account signed in on the same browser could read another's Prayer Closet, Saved Seeds, Amens, connections, blocks, mutes, goals, plans, saved devotionals and verses, circles, appeals, account status and preferences. Confirmed: Noah could read Hannah's prayer. | `src/lib/store.js`, every feature using `S.prayers`, `S.follows`, `S.blocked`, `S.muted`, `S.goals`, `S.plans`, `S.lessonsSeen`, `S.savedDevos`, `S.savedVerses`, `S.circles`, `S.appeals`, `S.account`, `S.notifPrefs`, `S.privacy`, and the per-Seed `amened`/`saved`/`shared` flags | Per-account data store (`src/lib/user-data.js`) with migration that keeps existing data | Fixed |
| C-2 | Critical | Seed edit, delete and share removal had no ownership check. A forged action deleted another member's Seed. | `src/features/seeds/seeds.view.js` | Seeds service checks ownership on every write | Fixed |
| H-1 | High | Moderation actions and appeal decisions did not check permissions. A member could trigger a permanent ban. | `src/features/moderation/moderation.view.js` | `moderation.review` / `moderation.suspend` / `moderation.ban` enforced in the action handlers | Fixed |
| H-2 | High | Account restrictions were enforced only by hiding the composer. Planting, replying and sharing did not re-check, so a direct call bypassed a restriction. | `src/features/seeds/seeds.view.js` | Seeds service refuses writes while restricted | Fixed |
| H-3 | High | Database: any holder of `staff.manage` could grant any permission to anyone, including themselves (privilege escalation). Administrators could also be granted `staff.manage`. | `supabase/migrations/0001_initial_schema.sql`, `src/config/permissions.js` | Grants are Owner-only, cannot target yourself or the Owner, and must be on the per-role grantable list (trigger). `staff.manage` is no longer grantable | Fixed |
| H-4 | High | Database: the issue update policy required only `issues.manage`, so closing (`issues.close`) and assigning (`issues.assign`) were not enforced at the database level. | `supabase/migrations/0001_initial_schema.sql` | Trigger checks the specific permission for status-closure and assignee changes | Fixed |
| M-1 | Medium | Accessibility: low contrast (dark-mode primary buttons 4.21:1; gold, warning and danger text 3.4–4.5:1); no `main` landmark on Log in and Create account; decorative logos announced as unlabeled images; heading levels skipped on Report an Issue; hidden toast still exposed to screen readers. | `src/styles/base.css`, `src/features/authentication/auth.view.js`, `src/components/branding/logos.js`, `src/components/ui/admin.js` | Color tokens adjusted within the palette; landmarks, labels and headings fixed; axe-core test added | Fixed |
| M-2 | Medium | `seeds.view.js` (394 lines) mixed the Seed card, composer, thread page, menus and business rules. | `src/features/seeds/seeds.view.js` | Split into card, composer, thread and actions modules, plus a service | Fixed |
| M-3 | Medium | Duplicated constants: demo password (8 places), email pattern (2), "closed" status lists (2, besides the schema), grantable permissions hard-coded in Feature Management instead of the config. | several | Single definitions in `src/content/demo-data.js`, `src/lib/validation.js`, `issue.schema.js` and `src/config/permissions.js` | Fixed |
| M-4 | Medium | Moderation wrote two logs: a demo-only `modLog` and the audit log. | `moderation.view.js`, `events.js` | Audit log is the only log; existing `modLog` entries are still displayed | Fixed |
| L-1 | Low | Six unused exports: `closeHelpMenu`, `IS_SIMULATED_PREVIEW`, `GRANTABLE`, `FEATURE_MANAGEMENT_ROLES`, `NON_DEFECT_CLOSURES`, `allFlags` (two were unused because their values were duplicated elsewhere; see M-3). | various | Removed, or put to use as the single source | Fixed |
| L-2 | Low | Navigation entries defined in three places (sidebar list, bottom bar, drawer extras). | `src/components/layout/shell.js` | One definition with a `mobile` marker | Fixed |
| L-3 | Low | Settings "demo status" control lets any member set their own account status, including back to Active. | `settings.view.js` | Shown only in the simulated preview, labelled as such; production has no such control | Fixed: the control was removed with the demonstration data (closed beta work) |

## After the cleanup

Measured the same way as the baseline, on the branch head.

| Check | Before | After |
|---|---|---|
| Prettier, ESLint, TypeScript, registry check | Pass | Pass |
| Unit tests | 40 / 40 | 56 / 56 |
| Database tests | 13 scenarios | 15 scenarios, all pass |
| Browser tests | 12 / 12 | 17 / 17 (adds 3 security regressions and 2 accessibility runs) |
| `npm audit` | 0 vulnerabilities | 0 vulnerabilities |
| Accessibility (axe-core, WCAG 2 A/AA and best practices, light and dark) | 5 rule types failing | 0 violations on the 14 screens tested |
| JS modules / lines | 64 / 6,341 | 70 / 6,963 |
| CSS lines | 2,281 | 2,286 |
| Bytes served (unminified) | 342,220 | 367,636 |
| Largest feature module | `seeds.view.js` 394 lines | `feature-management.view.js` 281 lines (Seeds modules now 58–234) |
| Amen click re-render (median) | 3.3 ms | 2.2–3.8 ms over three runs |
| DOMContentLoaded (local) | 422 ms, 69 requests | 326–519 ms over three runs, 75 requests |

The code grew by about 620 lines because the fixes add services, permission checks and per-account storage. Load time is within run-to-run noise; no speed optimisation was made or needed.

## Requested items that do not exist in the codebase

The sprint brief asks to review these. They have never been built, and adding them would be new features, which this sprint excludes. They're listed so the next feature sprint can plan them:

- Owner Control Center, User Management, Staff Account Management pages (role changes happen in the database only).
- Maintenance Mode and an Emergency Controls page. Per-flag emergency override exists in Feature Management.
- Feature flags for Garden Feed, Plant a Seed, Amen reactions, Cloud Replies, Share a Seed, Staff Account Management, Moderation and Maintenance Mode.

## Remaining debt (not fixed in this sprint)

| ID | Severity | Item | Recommendation |
|---|---|---|---|
| D-1 | High (production) | Everything is simulated client-side: roles, flags and data can be edited in browser storage. | Phase 3: Supabase Auth, server actions, RLS (designed and tested in `supabase/`). |
| D-2 | Medium | Older features (feed, profiles, settings, circles, prayer, study) still update state from their view modules rather than through services and repositories. | Add a service per feature when its backend is built (same pattern as issues and now Seeds). |
| D-3 | Medium | Type checking covers config, lib and services only, with `noImplicitAny` off. | Turn on `noImplicitAny` per module as modules gain types; full TypeScript arrives with Next.js. |
| D-4 | Medium | No rate limiting anywhere (preview has no server). | Production: rate-limit sign-in, sign-up, issue submission and posting (Supabase/edge middleware). |
| D-5 | Low | 69 separate module requests on first load (no bundler). | Accepted for the static preview; Next.js bundles in Phase 3. |
| D-6 | Low | ~~Broadcast sample notifications share one "read" flag across accounts.~~ Resolved: sample notifications are gone and every notification now names one recipient. | — |
| D-7 | Low | Disciplinary rule edits are not stored (they reset on reload). The sample moderation queue and demo accounts were removed. | Replace with `moderation_decisions` and a rules table in Phase 4. |
| D-8 | High (beta blocker) | The closed beta rules, invitations and statistics run in the browser; the database versions are designed and tested on Postgres but not connected. | Phase 2 in [beta-launch.md](beta-launch.md). |
| D-9 | Medium | Fellowship Circles cannot be created yet, so the page always shows its empty state. | Add circle creation for authorized staff (a new feature; needs approval). |
| D-10 | Medium | Lessons, devotionals, FAQ and daily encouragement were written for the preview and have no approval workflow. | Owner review before launch; a content approval process later. |
| D-11 | Low | `migrateLegacyUserData` only applies to data saved under the current storage key; data under the old demo key is intentionally ignored. | Remove once no stored data from before this change can exist. |
| D-12 | Low | Invitation links put the code in the URL hash, so it can appear in browser history. | Acceptable for single-use, expiring codes; production could exchange the code for a session-bound token on first open. |
| D-13 | High (beta blocker) | Only accounts and the Owner Control Center use Supabase; the other features still store data in the browser. | Next phase: move each feature to database services. |
| D-14 | Medium | Log in by username is not available with Supabase (it needs a server-side function so emails are never exposed). | Edge Function that resolves the username and signs in on the server. |
| D-15 | Medium | Pausing a tester is not in the database-backed Owner page yet (the database function exists). | Show tester access state through a database view the Owner can read. |
