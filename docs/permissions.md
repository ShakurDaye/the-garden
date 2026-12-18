# Roles and permissions

Registry: `src/config/permissions.js` (mirrored in the `permissions` and `role_permissions` tables). Checks: `can()` and `requirePermission()` in `src/lib/auth/permissions.js`; in production, `has_permission()` in Postgres and server-side checks in every route handler and server action.

| Permission | Owner | Developer | Administrator | Moderator | Member |
|---|:-:|:-:|:-:|:-:|:-:|
| `users.read` | ✓ | | ✓ | | |
| `users.manage` | ✓ | | | | |
| `staff.manage` | ✓ | | | | |
| `moderation.review` | ✓ | | ✓ | ✓ | |
| `moderation.suspend` | ✓ | | ✓ | ✓ | |
| `moderation.ban` | ✓ | | grant | | |
| `issues.create` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `issues.read.own` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `issues.read.all` | ✓ | ✓ | ✓ | | |
| `issues.manage` | ✓ | ✓ | ✓ | | |
| `issues.assign` | ✓ | | ✓ | | |
| `issues.verify` | ✓ | | ✓ | | |
| `issues.close` | ✓ | | ✓ | | |
| `features.read` | ✓ | ✓ | | | |
| `features.manage` (Development, QA, Staging) | ✓ | ✓ | | | |
| `features.manage.production` | ✓ | grant | | | |
| `audit.read` | ✓ | ✓ | ✓ | | |
| `analytics.read` (Owner Control Center statistics) | ✓ | | | | |
| `beta.manage` (invitations, tester access) | ✓ | | | | |
| `brand.manage` (Brand Assets page) | ✓ | | | | |

"grant" means the Owner can give that permission to one person in that role (`staff_permissions`). Only these two grants exist: `features.manage.production` for a Developer and `moderation.ban` for an Administrator (`GRANTABLE` in `src/config/permissions.js`, the `grantable_permissions` table in the database). Only the Owner grants or revokes, never to themselves, and never to members. In the preview this goes through `setStaffGrant()`; in the database a trigger (`validate_staff_grant`) and the `staff_permissions_grant` / `staff_permissions_revoke` policies enforce the same rules.

Rules:

- **Feature Management is visible only to the Owner and Developers.** Developers change flags in Development, QA and Staging; Production changes need the Owner, or the Owner's per-developer authorization.
- Developers don't verify (QA) or close issues, so a fix is always checked by someone else.
- Moderators do **not** get Issue Management permissions.
- Roles come from account data, never from the UI. An unknown role is treated as `member`.
- Hiding a link is not security. Every protected view is checked by the route guard, and every protected operation is checked again in its service (and in RLS in production).
- Prayer Closet entries, Saved Seeds and Bible studies have **no** staff permission. Only their owner can read them. In the preview each account's personal data lives under its own username (`src/lib/user-data.js`), so switching accounts in one browser never shows another member's prayers, goals, follows or saved Seeds.
- Only a Seed's author can edit, delete or un-share it. The Seeds service (`src/features/seeds/seeds.service.js`) checks this, and checks that the account may post or interact, on every write.
- Every moderation action (review, restrict/suspend, ban, appeal decisions) is checked in the moderation service against `MODERATION_ACTION_PERMISSION`. Disciplinary rules can be changed by the Owner only.
- Closing an issue (including Won't Fix and Duplicate) needs `issues.close`, and changing the assignee needs `issues.assign`, in the service and in the database.

- **No guest access.** Only Log in, Create account, the one-time Owner setup and the Community Guidelines are public. Every other page requires a signed-in account; signed-out visitors are sent to Log in and returned to the page afterwards (`src/lib/route-guard.js`).
- **Brand Assets** is Owner-only (`brand.manage`). The logo still appears across the site.
- **Faith journey** (New Believer or Disciple of Christ) is saved with the account at registration and never changed by the landing page cards when an existing member logs in. It grants no permissions.
- **Every new account is a Member.** Registration never offers a role. Staff roles are assigned only by the Owner (in the database).
- **Beta tester is a label, not a role.** Testers have Member permissions and nothing more.
- The Owner account is created once: in the preview through the one-time Owner setup screen, in production with `assign_first_owner()` in the database ([beta-launch.md](beta-launch.md)). No credentials exist in the code.

There are no demo accounts. Automated tests use fictional accounts from `tests/fixtures/`.
