# Changelog

All notable changes. Dates are in Eastern Time.

## [Unreleased] — remove guest access and demo features (branch `feature/remove-guest-and-demo`)

### Removed
- Guest access: the "Explore as a guest" option, guest sessions and guest navigation. Every member page now needs an account; signed-out visitors opening one are sent to Log in and returned there afterwards.
- The Brand Assets link and the interactive preview notice from the landing page.
- The Owner setup link and preview notices from Log in and Create account.
- "Simulated", "preview" and "demo" wording from pages members see (moderation messages, the issue report form, devotionals, lessons, the menu).

### Changed
- The journey choice offers two options: Create My Account and Log In.
- Log in shows only the logo, "Welcome Back", the sign-in fields, Remember me, Forgot password and Create an account; the button reads "Log In".
- Brand Assets is Owner-only (`brand.manage`) and listed in the Owner's navigation.
- Forgot password says plainly that email reset isn't available yet, instead of pretending to send an email.

### Tests
- New: `tests/unit/route-guard.test.js`, `tests/e2e/test_auth_access.py`. Guest steps in existing tests replaced with sign-in checks.

## [Unreleased] — closed beta preparation (branch `feature/closed-beta-data`)

The Garden now starts empty and shows only real records. Not yet released: the database still has to be connected before testers are invited (see [beta-launch.md](beta-launch.md)).

### Removed
- All demonstration data from the app: demo and fictional accounts, sample Seeds, testimonies, replies, Amen counts, notifications, Fellowship Circles, issues, moderation items and account statuses. They now live only in `tests/fixtures/` for automated tests. Details: [data-cleanup.md](data-cleanup.md).
- Demo sign-in buttons, the shared demo password and the member "demo status" control.
- The simulated Amen added to every new Seed, and invented follower counts.
- The placeholder security address.

### Added
- Closed beta: invitation-only registration, single-use invitations that expire after 7 days, tester access pause and restore, and a dismissible Closed Beta notice.
- One-time Owner setup with no hardcoded credentials.
- Owner Control Center with statistics counted from stored records, a registrations chart and Beta Access Management.
- Consistent empty states with the approved wording.
- Real notifications when someone Amens, replies to or shares your Seed, or follows you.

### Changed
- Every new account is a Member; profiles and circles show real counts.
- Deleting your account removes only your own account and content. It previously erased every account in the browser.
- Lessons and devotionals moved to `src/content/platform-content.js` and are marked as awaiting approval.

### Feature flag changes
- Added `new_user_registration`, `closed_beta_mode` and `beta_invitations` (Access category), all on by default, so registration is invitation-only.
- Turning Closed Beta Mode off also turns registration off; only the Owner can open public registration; ambiguous states fail closed.

### Database changes
- `0001_initial_schema.sql` (not yet applied anywhere) gains `beta_invitations`, `profiles.beta_tester`, the `handle_new_user` sign-up trigger, invitation and tester functions, flag triggers, `owner_metrics()` and the operator-only Owner bootstrap. `seed.sql` adds `analytics.read`, `beta.manage` and the three flags.

### Tests
- Unit tests: clean start, closed beta and Owner statistics. Database tests 16–24. Browser: closed beta acceptance from an empty site, accessibility on the empty site. Existing tests now use the isolated fixture world.

## [Unreleased] — code cleanup and technical debt sprint (branch `refactor/codebase-cleanup`)

No new features and no change to how the site looks or works, apart from the security fixes below and slightly adjusted colours for readability. Full findings: [technical-debt.md](technical-debt.md).

### Security
- **Personal data is now kept per account.** Previously, everyone signing in on the same browser shared one Prayer Closet, Saved Seeds, follows, goals and preferences. Existing data is kept and given to the next account that signs in.
- Only a Seed's author can edit, delete or un-share it. Restricted accounts can no longer plant, reply or share through a direct call.
- Moderation actions and appeal decisions now check the moderator's permissions. Disciplinary rules can be changed by the Owner only. Appeal decisions update the member who appealed, not the reviewer.
- Database: staff grants are Owner-only, never to yourself, and limited to a per-role list (`grantable_permissions`). Closing an issue needs `issues.close` and reassigning needs `issues.assign`.

### Changed
- Administrators can no longer be granted `staff.manage`; the only grants are `features.manage.production` (Developer) and `moderation.ban` (Administrator).
- Moderation writes only to the audit log; older moderation log entries are still shown.
- The settings "demo status" control appears only in the simulated preview.

### Fixed (accessibility)
- Text and button colours meet WCAG AA contrast (4.5:1) in light and dark mode.
- Log in and Create account have a main landmark; decorative logos are hidden from screen readers; heading levels no longer skip on Report an Issue; the hidden notice is no longer read out.

### Refactored
- `seeds.view.js` split into card, composer, thread and actions modules plus `seeds.service.js`.
- Event handlers moved out of `events.js` into their features; navigation defined once; shared constants (demo password, email check, closed statuses, grantable permissions) defined once; unused exports removed.
- One helper (`attempt()`) for calling services from views.

### Tests and tooling
- New unit tests (Seeds, per-account data, moderation), browser security regressions and an axe-core accessibility test; two new database tests. Feature registry lists each feature's services.
- New dev dependency: `axe-core` 4.10.3. CI's browser job now runs `npm ci`.
- New `CLAUDE.md` with the project's standing engineering rules.

### Database changes
- `0001_initial_schema.sql` (not yet applied anywhere) gains `grantable_permissions`, the `validate_staff_grant` trigger, the `staff_permissions_grant` / `staff_permissions_revoke` policies, and wider checks in `enforce_qa_before_closure`. `seed.sql` adds the grantable rows.

### Feature flag changes
- None.

## [0.4.0] — 2026-12-16

### Changed
- **Two-column layout.** The right-hand sidebar was removed. The main column now goes up to 800px wide next to the navigation, and the icon-only sidebar starts below 1000px wide. Its content still lives on its own pages: Daily Encouragement is on both dashboards, Growing Seeds and Suggested Connections are on Explore, and the circles are on Fellowship Circles.
- **Navigation:** the separate Report an Issue and My Reported Issues links are replaced by one **Help & Support** button (question mark) below Settings. Its menu supports keyboard navigation, tooltips, outside-click and Escape dismissal, and works in the mobile menu, on tablets and in dark mode.
- **My Reported Issues:** card layout with tracking number, status and latest team update; centered empty state ("No reported issues"); privacy notice now names who can see reports (you, the Owner, Administrators and Developers).

### Fixed
- Mobile menu items were centered and misaligned, because a rule for the collapsed sidebar also applied inside the drawer.

### Feature flag changes
- Added `help_support_button` (on). It controls the navigation entry point only.

### Database changes
- `supabase/seed.sql` adds the `help_support_button` flag definition.

## [0.3.1] — 2026-12-16

### Changed
- **Feature Management is now visible only to the Owner and Developers.** Administrators no longer have `features.read`.
- New **Developer** role: changes flags in Development, QA and Staging; investigates and updates issues; reads audit and error logs. Developers don't verify or close issues.
- New permission `features.manage.production`: Production flag changes need the Owner, or a developer the Owner authorizes on the Feature Management page.
- Demo account `devlena` (Developer).

### Database changes
- `app_role` gains `developer`; seed adds `features.manage.production` and developer role permissions; `feature_flag_configs` write policy requires `features.manage.production` for Production rows. (Migration not yet applied anywhere.)

## [0.3.0] — 2026-12-16

### Added
- **Website Issue Reporting** (`#report-issue`): validated form, severity, optional steps, attachments, opt-in diagnostics, tracking numbers (`GRD-####`), confirmation page.
- **My Reported Issues** (`#my-issues`): members see their own reports, status timeline and team replies.
- **Issue Management** (`#admin-issues`): backlog with filters, Kanban board, QA verification queue, issue details (status, priority, severity, assignee, reporter messages, internal notes, attachments, diagnostics, QA results, linked flags, history).
- **Feature Management** (`#feature-management`): nine issue-management flags; per-environment configuration; targeting and rollout; dependencies; reason and issue link required for changes; history with rollback; Owner emergency override; Owner authorization of administrators.
- **Audit Logs** (`#audit-logs`): append-only admin actions (flags, issues, moderation, staff permissions) and protected application error log.
- Roles: Owner, Administrator, Moderator, Member, with a central permission registry. Demo accounts `gardenowner`, `joyadmin`, `calebmod`.
- Route guard for every view; URL hash routing so direct links work and are checked.
- Error boundary and global error logging with correlation IDs, independent of Issue Reporting.
- Production database migration (`supabase/migrations/0001_initial_schema.sql`) with RLS, constraints, indexes and triggers; reference seed data.
- Tests: 32 unit, 12 database integration, 7 e2e test files (including the original 53 checks). CI workflow.
- Feature registry (`src/config/feature-registry.js`, `docs/feature-registry.md`) with an automated consistency check.
- Documentation in `docs/`.

### Changed
- **Refactor:** the single 944-line `index.html` was split into 35+ ES modules by feature, with no behavior change (verified by the original e2e suite).
- Code formatted with Prettier; ESLint and TypeScript strict checks added.
- Moderation is now visible only to accounts with `moderation.review`. Members previously saw a "Moderator demo" link.
- Notifications are addressed per account.
- Moderation actions are also recorded in the audit log.

### Feature flag changes
- Added: `website_issue_reporting`, `issue_management`, `my_reported_issues`, `issue_attachments`, `issue_diagnostics`, `issue_notifications`, `issue_qa_verification`, `issue_kanban_board` (all on), `issue_external_integration` (off, not implemented).

### Database changes
- Initial schema (not yet applied to any environment).

## [0.2.0] — 2026-12-16
### Fixed
- Dark mode: toggle now follows the theme the page is actually showing; contrast, artwork, avatars and toast readability.

## [0.1.0] — 2026-12-16
### Added
- Initial interactive preview: landing, journeys, auth, dashboards, Garden Feed, custom icons, profiles, Prayer Closet, Fellowship Circles, moderation demo, settings, brand assets.
