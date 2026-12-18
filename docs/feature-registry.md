# Feature registry

Generated from `src/config/feature-registry.js` by `npm run docs:registry`. Do not edit by hand.

| Feature | Key | Status | Source |
|---|---|---|---|
| Authentication | `authentication` | Preview (simulated), backend designed | `src/features/authentication/` |
| Closed beta access | `beta-access` | Preview (simulated), backend designed | `src/features/beta-access/` |
| Owner Control Center | `owner-control-center` | Preview (simulated), backend designed | `src/features/owner-control-center/` |
| Onboarding and landing | `onboarding` | Preview (simulated) | `src/features/landing/` |
| Dashboards (New Believer and Disciple of Christ) | `dashboards` | Placeholder | `src/features/dashboards/` |
| Garden Feed | `garden-feed` | Preview (simulated), backend designed | `src/features/garden-feed/` |
| Seeds, Amen, Replies, Share a Seed, Saved Seeds | `seeds` | Preview (simulated), backend designed | `src/features/seeds/` |
| Connections | `connections` | Preview (simulated), backend designed | `src/features/connections/` |
| Profiles | `profiles` | Preview (simulated), backend designed | `src/features/profiles/` |
| Notifications | `notifications` | Preview (simulated), backend designed | `src/features/notifications/` |
| Bible Study | `bible-study` | Placeholder | `src/features/bible-study/` |
| Devotionals | `devotionals` | Placeholder | `src/features/devotionals/` |
| Prayer Closet | `prayer-closet` | Preview (simulated), backend designed | `src/features/prayer-closet/` |
| Fellowship Circles | `fellowship-circles` | Placeholder | `src/features/fellowship-circles/` |
| Settings | `settings` | Preview (simulated) | `src/features/settings/` |
| Moderation | `moderation` | Preview (simulated), backend designed | `src/features/moderation/` |
| Website Issue Reporting | `issue-reporting` | Preview (simulated), backend designed | `src/features/issue-reporting/` |
| Help & Support | `help-support` | Preview (simulated) | `src/components/navigation/` |
| Issue Management | `issue-management` | Preview (simulated), backend designed | `src/features/issue-management/` |
| Feature Management | `feature-management` | Preview (simulated), backend designed | `src/features/feature-management/` |
| Audit Logs | `audit-logs` | Preview (simulated), backend designed | `src/features/audit-logs/` |
| Branding | `branding` | Preview (simulated) | `src/features/branding/` |

## Authentication

Log in, invitation-aware registration, one-time Owner setup, password change and deleting your own account. New accounts are always Members.

- **Key:** `authentication`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/authentication/`
- **Services:** `src/features/authentication/auth.service.js`, `src/features/authentication/supabase-auth.service.js`, `src/lib/supabase-client.js`
- **Routes:** `#login`, `#register`, `#owner-setup`
- **Feature flags:** `new_user_registration`
- **Tables:** `profiles`, `user_roles`
- **Permissions:** —
- **Depends on:** `beta-access`
- **Tests:** `tests/unit/beta-access.test.js`, `tests/unit/clean-start.test.js`, `tests/e2e/test_closed_beta.py`, `tests/e2e/test_auth_access.py`, `tests/unit/route-guard.test.js`, `tests/unit/supabase-auth.test.js`, `tests/e2e/test_core_flows.py`, `tests/integration/rls.test.sql`
- **Known limitations:** Preview accounts live in this browser with a non-secure hash. Production uses Supabase Auth (verified email) and the handle_new_user sign-up trigger; the Owner is assigned in the database. Signing in is not switchable by feature flags.

## Closed beta access

Invitation-only registration while Closed Beta Mode is on: single-use, expiring invitations, tester access, and the dismissible Closed Beta notice.

- **Key:** `beta-access`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/beta-access/`
- **Services:** `src/features/beta-access/beta-access.service.js`, `src/features/beta-access/supabase-beta.service.js`, `src/lib/feature-flags.js`
- **Routes:** `#owner`
- **Feature flags:** `closed_beta_mode`, `beta_invitations`
- **Tables:** `beta_invitations`, `profiles`
- **Permissions:** `beta.manage`
- **Depends on:** —
- **Tests:** `tests/unit/beta-access.test.js`, `tests/e2e/test_closed_beta.py`, `tests/integration/rls.test.sql`
- **Known limitations:** Preview invitations are stored in this browser and must be sent by the Owner. Production stores only token hashes and pauses testers with Supabase Auth bans.

## Owner Control Center

Owner-only platform statistics calculated from stored records, a registrations chart, and Beta Access Management.

- **Key:** `owner-control-center`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/owner-control-center/`
- **Services:** `src/features/owner-control-center/analytics.service.js`
- **Routes:** `#owner`
- **Feature flags:** —
- **Tables:** `profiles`, `user_roles`, `seeds`, `reactions`, `replies`, `reposts`, `website_issues`, `content_reports`
- **Permissions:** `analytics.read`, `beta.manage`
- **Depends on:** `beta-access`
- **Tests:** `tests/unit/clean-start.test.js`, `tests/e2e/test_closed_beta.py`, `tests/e2e/test_accessibility.py`, `tests/integration/rls.test.sql`
- **Known limitations:** User Management, Staff Management, Emergency Controls and Maintenance Mode are not built yet. Preview numbers come from this browser.

## Onboarding and landing

Scripture-first landing page and spiritual journey selection.

- **Key:** `onboarding`
- **Status:** Preview (simulated)
- **Source:** `src/features/landing/`
- **Services:** —
- **Routes:** `#landing`
- **Feature flags:** —
- **Tables:** `profiles`
- **Permissions:** —
- **Depends on:** —
- **Tests:** `tests/e2e/test_core_flows.py`
- **Known limitations:** Scripture of the day rotates through a fixed KJV list.

## Dashboards (New Believer and Disciple of Christ)

Personalized home pages for each journey.

- **Key:** `dashboards`
- **Status:** Placeholder
- **Source:** `src/features/dashboards/`
- **Services:** —
- **Routes:** `#home`
- **Feature flags:** —
- **Tables:** `profiles`
- **Permissions:** —
- **Depends on:** `bible-study`, `devotionals`
- **Tests:** `tests/e2e/test_core_flows.py`
- **Known limitations:** Lesson and journey content was written for the preview and awaits Owner approval.

## Garden Feed

Feed with filters and Explore search.

- **Key:** `garden-feed`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/garden-feed/`
- **Services:** —
- **Routes:** `#feed`, `#explore`
- **Feature flags:** —
- **Tables:** `seeds`, `connections`, `user_blocks`, `user_mutes`
- **Permissions:** —
- **Depends on:** `seeds`
- **Tests:** `tests/e2e/test_core_flows.py`
- **Known limitations:** Ranking is a simple local formula.

## Seeds, Amen, Replies, Share a Seed, Saved Seeds

Posting, reactions, replies, reposts and bookmarks with simulated moderation.

- **Key:** `seeds`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/seeds/`
- **Services:** `src/features/seeds/seeds.service.js`
- **Routes:** `#seed`, `#saved`
- **Feature flags:** —
- **Tables:** `seeds`, `replies`, `reactions`, `reposts`, `saved_seeds`
- **Permissions:** —
- **Depends on:** `moderation`
- **Tests:** `tests/e2e/test_core_flows.py`, `tests/integration/rls.test.sql`, `tests/unit/seeds.test.js`, `tests/e2e/test_security_regressions.py`
- **Known limitations:** Automated moderation is a keyword check until the AI moderation service is connected.

## Connections

Follow, mute and block.

- **Key:** `connections`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/connections/`
- **Services:** —
- **Routes:** —
- **Feature flags:** —
- **Tables:** `connections`, `user_blocks`, `user_mutes`
- **Permissions:** —
- **Depends on:** —
- **Tests:** `tests/e2e/test_core_flows.py`, `tests/unit/user-data.test.js`
- **Known limitations:** —

## Profiles

Public profiles and editing.

- **Key:** `profiles`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/profiles/`
- **Services:** —
- **Routes:** `#profile`
- **Feature flags:** —
- **Tables:** `profiles`
- **Permissions:** —
- **Depends on:** —
- **Tests:** `tests/e2e/test_core_flows.py`
- **Known limitations:** No photo uploads yet.

## Notifications

Per-account notifications and preferences.

- **Key:** `notifications`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/notifications/`
- **Services:** `src/features/notifications/notifications.service.js`
- **Routes:** `#notifications`
- **Feature flags:** `issue_notifications`
- **Tables:** `notifications`
- **Permissions:** —
- **Depends on:** —
- **Tests:** `tests/unit/issues.test.js`
- **Known limitations:** No real-time delivery.

## Bible Study

SOAP study, memorization, reading plans and lessons.

- **Key:** `bible-study`
- **Status:** Placeholder
- **Source:** `src/features/bible-study/`
- **Services:** —
- **Routes:** `#study`, `#lesson`
- **Feature flags:** —
- **Tables:** `bible_studies`
- **Permissions:** —
- **Depends on:** —
- **Tests:** `tests/e2e/test_core_flows.py`
- **Known limitations:** Study libraries are placeholders.

## Devotionals

Daily devotionals and saved devotionals.

- **Key:** `devotionals`
- **Status:** Placeholder
- **Source:** `src/features/devotionals/`
- **Services:** —
- **Routes:** `#devotionals`
- **Feature flags:** —
- **Tables:** —
- **Permissions:** —
- **Depends on:** —
- **Tests:** `tests/e2e/test_core_flows.py`
- **Known limitations:** Two devotionals, awaiting Owner approval.

## Prayer Closet

Private prayer journal.

- **Key:** `prayer-closet`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/prayer-closet/`
- **Services:** —
- **Routes:** `#prayer`
- **Feature flags:** —
- **Tables:** `prayer_journals`
- **Permissions:** —
- **Depends on:** —
- **Tests:** `tests/e2e/test_core_flows.py`, `tests/integration/rls.test.sql`, `tests/unit/user-data.test.js`, `tests/e2e/test_security_regressions.py`
- **Known limitations:** Private to the owner; no staff access by design.

## Fellowship Circles

Community groups.

- **Key:** `fellowship-circles`
- **Status:** Placeholder
- **Source:** `src/features/fellowship-circles/`
- **Services:** —
- **Routes:** `#circles`, `#circle`
- **Feature flags:** —
- **Tables:** `fellowship_circles`, `circle_members`
- **Permissions:** —
- **Depends on:** —
- **Tests:** `tests/e2e/test_core_flows.py`
- **Known limitations:** Circles cannot be created yet, so the page shows its empty state until staff circle creation is built.

## Settings

Account, journey, privacy, notification and status settings.

- **Key:** `settings`
- **Status:** Preview (simulated)
- **Source:** `src/features/settings/`
- **Services:** —
- **Routes:** `#settings`
- **Feature flags:** —
- **Tables:** `profiles`, `account_restrictions`, `appeals`
- **Permissions:** —
- **Depends on:** —
- **Tests:** `tests/e2e/test_core_flows.py`, `tests/unit/user-data.test.js`
- **Known limitations:** —

## Moderation

Review queue, disciplinary actions, appeals.

- **Key:** `moderation`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/moderation/`
- **Services:** `src/features/moderation/moderation.service.js`
- **Routes:** `#moderation`, `#guidelines`
- **Feature flags:** —
- **Tables:** `content_reports`, `moderation_decisions`, `account_restrictions`, `appeals`
- **Permissions:** `moderation.review`, `moderation.suspend`, `moderation.ban`
- **Depends on:** `audit-logs`
- **Tests:** `tests/e2e/test_core_flows.py`, `tests/integration/rls.test.sql`, `tests/unit/moderation.test.js`, `tests/e2e/test_security_regressions.py`
- **Known limitations:** AI moderation is simulated with keywords.

## Website Issue Reporting

Members report technical issues and follow their reports.

- **Key:** `issue-reporting`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/issue-reporting/`
- **Services:** `src/features/issue-reporting/issue-reporting.service.js`
- **Routes:** `#report-issue`, `#my-issues`, `#my-issue`
- **Feature flags:** `website_issue_reporting`, `my_reported_issues`, `issue_attachments`, `issue_diagnostics`
- **Tables:** `website_issues`, `issue_attachments`, `issue_status_history`, `issue_comments`
- **Permissions:** `issues.create`, `issues.read.own`
- **Depends on:** `feature-management`, `audit-logs`
- **Tests:** `tests/unit/issues.test.js`, `tests/e2e/test_issue_flags.py`, `tests/integration/rls.test.sql`
- **Known limitations:** Attachments are kept in browser storage (images under 1.5 MB only). Production uses Supabase Storage with virus scanning.

## Help & Support

Question-mark button in the main navigation with a menu linking to Report an Issue and My Reported Issues. Navigation only.

- **Key:** `help-support`
- **Status:** Preview (simulated)
- **Source:** `src/components/navigation/`
- **Services:** —
- **Routes:** —
- **Feature flags:** `help_support_button`
- **Tables:** —
- **Permissions:** `issues.create`, `issues.read.own`
- **Depends on:** `issue-reporting`, `feature-management`
- **Tests:** `tests/unit/navigation.test.js`, `tests/e2e/test_help_support.py`
- **Known limitations:** Each menu option still follows its own flag; the button hides when neither option is available.

## Issue Management

Staff backlog, Kanban, QA verification, notes and assignment.

- **Key:** `issue-management`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/issue-management/`
- **Services:** `src/features/issue-management/issue-management.service.js`
- **Routes:** `#admin-issues`, `#admin-issue`
- **Feature flags:** `issue_management`, `issue_kanban_board`, `issue_qa_verification`, `issue_notifications`, `issue_external_integration`
- **Tables:** `website_issues`, `issue_assignments`, `issue_status_history`, `issue_internal_notes`, `qa_verification_results`, `issue_feature_flag_links`
- **Permissions:** `issues.read.all`, `issues.manage`, `issues.assign`, `issues.verify`, `issues.close`
- **Depends on:** `issue-reporting`, `feature-management`
- **Tests:** `tests/unit/issues.test.js`, `tests/e2e/test_issue_flags.py`, `tests/integration/rls.test.sql`
- **Known limitations:** External tracker integration is not implemented and stays off.

## Feature Management

Per-environment feature flags with targeting, rollout, history, rollback and emergency override.

- **Key:** `feature-management`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/feature-management/`
- **Services:** `src/lib/feature-flags.js`, `src/lib/auth/permissions.js`
- **Routes:** `#feature-management`
- **Feature flags:** —
- **Tables:** `feature_flags`, `feature_flag_configs`, `feature_flag_history`
- **Permissions:** `features.read`, `features.manage`, `features.manage.production`, `staff.manage`
- **Depends on:** `audit-logs`
- **Tests:** `tests/unit/feature-flags.test.js`, `tests/e2e/test_issue_flags.py`, `tests/integration/rls.test.sql`, `tests/unit/permissions.test.js`
- **Known limitations:** Evaluation runs in the browser in the preview; production enforces it on the server and in RLS.

## Audit Logs

Append-only administrative audit log and protected application error log.

- **Key:** `audit-logs`
- **Status:** Preview (simulated), backend designed
- **Source:** `src/features/audit-logs/`
- **Services:** `src/lib/audit.js`
- **Routes:** `#audit-logs`
- **Feature flags:** —
- **Tables:** `admin_audit_logs`
- **Permissions:** `audit.read`
- **Depends on:** —
- **Tests:** `tests/unit/feature-flags.test.js`, `tests/e2e/test_issue_flags.py`, `tests/integration/rls.test.sql`
- **Known limitations:** Preview logs live in the browser and can be cleared by clearing site data.

## Branding

Logos and icons used across the site, and the Owner-only Brand Assets page.

- **Key:** `branding`
- **Status:** Preview (simulated)
- **Source:** `src/features/branding/`
- **Services:** —
- **Routes:** `#brand`
- **Feature flags:** —
- **Tables:** —
- **Permissions:** `brand.manage`
- **Depends on:** —
- **Tests:** `tests/e2e/test_auth_access.py`, `tests/unit/route-guard.test.js`, `tests/e2e/test_accessibility.py`
- **Known limitations:** The page is Owner-only, but the logo artwork itself ships with the site because it appears on every page. Original design files are not in the repository.
