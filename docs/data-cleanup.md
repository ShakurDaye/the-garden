# Demonstration data cleanup

December 2026, branch `feature/closed-beta-data`. The Garden now starts empty, and everything shown comes from real records created by people using it.

## Where demonstration data came from

| Source | What it held | Classification | What happened |
|---|---|---|---|
| `src/content/demo-data.js` | 6 demo accounts (`gardenowner`, `devlena`, `joyadmin`, `calebmod`, `hannah`, `newleaf`) with a shared password; 7 fictional members (`graceinbloom`, `dreyes`, `miriamhale`, `sampark`, `ruthadeyemi`, `pastoreli`, `jonahw`) with bios and testimonies; 9 Seeds with replies and invented Amen counts; 6 Fellowship Circles with invented member counts | Demonstration | Moved to `tests/fixtures/demo-content.js` (tests only) |
| `src/content/demo-data.js` | New Believer lessons, reading plans, devotionals, FAQ, study topics and books, daily encouragement | Curated platform content (awaiting approval) | Kept, now in `src/content/platform-content.js` |
| `src/content/demo-issues.js` | 4 sample website issues with assignments, QA results and history | Demonstration | Moved to `tests/fixtures/demo-issues.js` |
| `src/content/scripture.js` | KJV verses and Scripture of the Day | Approved content (public-domain Scripture) | Kept unchanged |
| `src/lib/store.js` `fresh()` | 4 sample notifications, 3 sample moderation items, fictional account statuses and violation counts, issue counter starting at 4, a placeholder support address | Demonstration | Removed: a new store starts empty. Notifications and moderation items moved to the test fixtures |
| `src/lib/store.js` `normalize()` | Re-added the demo accounts every time stored data was loaded | Repopulation | Removed |
| `src/lib/user-data.js` | Every new account started with 2 sample prayers, 2 goals, 2 follows, a saved verse and a joined circle | Demonstration | Removed: new accounts start empty |
| `src/features/seeds/composer.view.js` | A timer added a fake Amen and notification from a fictional member 5 seconds after every new Seed | Artificial engagement | Removed |
| `src/features/profiles/profile.view.js` | Follower count computed as `12 + username length × 3`; other members' connections were the fictional members list | Fake statistics | Replaced with real counts |
| `src/features/authentication/auth.view.js` | One-click demo sign-in buttons and the demo password on the Log in page | Demonstration | Removed |
| `src/features/settings/settings.view.js` | A control letting any member set their own account status | Demonstration | Removed |
| `src/config/support.js` | `security@thegarden.example` placeholder address | Placeholder | Removed; a real address is a launch requirement |
| Dashboards, Bible Study | Links to the fictional "New Roots" and "Romans Road Study" circles | Demonstration | Replaced with links to Fellowship Circles |
| `supabase/seed.sql` | Reference data only (permissions, roles, flag definitions) | Configuration | Kept; no people or content |

## Genuine data that may already exist

- **Database:** none. The Supabase migration has never been applied, so there are no production records to clean.
- **Visitors' browsers:** anyone who used the GitHub Pages preview has data in their own browser under the storage key `garden-preview-v1`. Some of it could be things they typed. That data:
  - is **not read** any more (the app now uses `garden-local-v2`), so the demo content cannot come back;
  - is **not deleted**, because it is on their device and its origin can't be verified from here;
  - is not migrated, because it mixes demo records with anything they typed, with no reliable way to tell them apart.

## Backup and recovery plan

- Everything removed from the app is preserved in Git history (commits before `0002a04`) and, for testing, in `tests/fixtures/`.
- No database was modified. Before the first real data import or any destructive migration, take a Supabase backup (Database → Backups) and keep a rollback migration, per `docs/database-schema.md`.
- Old browser data stays where it is. If a visitor needs it, it can be read from their browser's storage under `garden-preview-v1`.

## How demonstration data is kept out

- `tests/unit/clean-start.test.js` fails if any fictional username, the demo password, a placeholder domain or a fixture import appears anywhere in `src/` or `index.html`, and checks that a new store and a new account start empty.
- `tests/e2e/test_closed_beta.py` starts from an empty browser and checks that nothing fictional appears, then and after a reload.
- Test browsers get the fixture world only through `tests/e2e/conftest.py`; the `clean_page` fixture runs with nothing stored.
- `supabase/seed.sql` contains reference data only. Fixtures are never run against a shared database.
