# Roles and permissions

Registry: `src/config/permissions.js` (mirrored in the `permissions` and `role_permissions` tables). Checks: `can()` and `requirePermission()` in `src/lib/auth/permissions.js`; in production, `has_permission()` in Postgres and server-side checks in every route handler and server action.

| Permission | Owner | Developer | Administrator | Moderator | Member |
|---|:-:|:-:|:-:|:-:|:-:|
| `users.read` | ✓ | | ✓ | | |
| `users.manage` | ✓ | | | | |
| `staff.manage` | ✓ | | grant | | |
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

"grant" means the Owner can give that permission to one person in that role (`staff_permissions`). Grants never apply to members.

Rules:

- **Feature Management is visible only to the Owner and Developers.** Developers change flags in Development, QA and Staging; Production changes need the Owner, or the Owner's per-developer authorization.
- Developers don't verify (QA) or close issues, so a fix is always checked by someone else.
- Moderators do **not** get Issue Management permissions.
- Roles come from account data, never from the UI. An unknown role is treated as `member`.
- Hiding a link is not security. Every protected view is checked by the route guard, and every protected operation is checked again in its service (and in RLS in production).
- Prayer Closet entries, Saved Seeds and Bible studies have **no** staff permission. Only their owner can read them.

Demo accounts (preview only, password `Garden123!`): `gardenowner` (Owner), `devlena` (Developer), `joyadmin` (Administrator), `calebmod` (Moderator), `hannah` and `newleaf` (Members).
