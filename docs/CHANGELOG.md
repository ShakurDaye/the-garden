# Changelog

All notable changes. Dates are in Eastern Time.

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
