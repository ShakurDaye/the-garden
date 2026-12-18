# Database schema

`supabase/migrations/0001_initial_schema.sql` (Postgres 15+ / Supabase). Reference data: `supabase/seed.sql`. It is tested by `tests/integration/rls.test.sql` against real Postgres in CI.

## Tables by area

| Area | Tables |
|---|---|
| People and access | `profiles` (with `beta_tester`), `user_roles`, `permissions`, `role_permissions`, `staff_permissions`, `grantable_permissions`, `beta_invitations` |
| Feature flags | `feature_flags`, `feature_flag_configs` (per environment), `feature_flag_history` |
| Social | `seeds`, `replies`, `reactions`, `reposts`, `connections`, `user_blocks`, `user_mutes`, `saved_seeds`, `notifications` |
| Private spaces | `prayer_journals`, `bible_studies` |
| Community | `fellowship_circles`, `circle_members` |
| Issues | `website_issues`, `issue_attachments`, `issue_assignments`, `issue_status_history`, `issue_comments`, `issue_internal_notes`, `qa_verification_results`, `issue_feature_flag_links`; view `issue_audit_logs` |
| Moderation | `content_reports`, `moderation_decisions`, `account_restrictions`, `appeals` |
| Audit | `admin_audit_logs` (append-only) |

## Key relationships

- `profiles.id` → `auth.users.id`; nearly everything references `profiles`.
- `website_issues.reporter_id` / `assignee_id` → `profiles`. Child tables (`issue_*`, `qa_verification_results`) cascade with the issue, **except attachments** (`on delete restrict`, so they are preserved).
- `feature_flag_configs` (flag × environment) → `feature_flags`; `issue_id` → `website_issues` links a change to a defect.
- `issue_feature_flag_links` is the many-to-many between issues and flags.
- `admin_audit_logs.issue_id` → `website_issues` (optional).

## Integrity enforced by the database

- **Unique constraints:** one Amen per user per Seed (`reactions` primary key), one repost per user per Seed, unique usernames, unique issue tracking IDs (`GRD-0001`, from a sequence).
- **Checks:** text lengths (Seeds ≤ 500), rollout 0–100, attachment type and size ≤ 10 MB, a user can't follow themselves, an automated decision cannot be a ban.
- **Triggers:** QA pass required before `Resolved`/`Closed`, `issues.close` required for any closing status and `issues.assign` for a new assignee (`enforce_qa_before_closure`, on status and assignee changes); staff grants limited to the `grantable_permissions` list for the target's role, never to yourself (`validate_staff_grant`); audit log update/delete forbidden; `updated_at` maintenance.
- **Indexes** on feed order, author timelines, issue status/priority, reporter, history and audit time.

## Applied migrations

| Environment | Project | Applied |
|---|---|---|
| Staging (closed beta) | `the-garden-beta` | `0001_initial_schema.sql` + `seed.sql`, `0002_api_access.sql` (all 2026-12-17). `0003_username_check.sql` pending |

Applied migrations are never edited. New changes go in the next numbered file.

## Registration helpers

`registration_mode()`, `invitation_is_valid(token)` and `username_available(candidate)` (migration 0003) can be called before signing in, so the registration page can explain problems before creating the account. They reveal nothing private: usernames are public, and whether an email is registered is never checked this way.

## Environment

`deployment_settings` holds the one environment a database serves (`development`, `qa`, `staging` or `production`), read through `app_environment()`. A session setting `app.environment` takes precedence where the host allows it. If neither is set, every flag reads as off and registration is closed. The setup file from `scripts/build-supabase-setup.mjs` records it.

## Sign-up and closed beta

- `handle_new_user()` runs for every new `auth.users` row (app sign-up or dashboard). It applies the registration rules (`registration_mode()`: registration flag, invitation-only closed beta, fail closed), checks and uses up the invitation, and creates the profile with the **Member** role. A refused sign-up creates nothing.
- `beta_invitations` stores only the SHA-256 hash of each code. Codes come from `create_beta_invitation()` (Owner, `beta.manage`, while `beta_invitations` is on), expire after 7 days, and are single-use. `revoke_beta_invitation()` revokes pending ones; `invitation_is_valid()` lets the sign-up page check a code.
- `set_tester_access()` pauses or restores a tester through Supabase Auth's `banned_until`.
- Flag triggers: turning `closed_beta_mode` off turns `new_user_registration` off; only the Owner can turn registration on while Closed Beta Mode is off.
- Owner bootstrap: `create_bootstrap_invitation()` and `assign_first_owner()` can be run only by the database operator, and only while no Owner exists ([beta-launch.md](beta-launch.md)).
- `owner_metrics()` returns the Owner Control Center statistics (`analytics.read`); definitions in [owner-analytics.md](owner-analytics.md).

## Row-level security summary

RLS is enabled on every table. Highlights:

- Seeds, replies and reposts are inserted as `held`. Only the moderation service (service role) makes them `live`. Restricted accounts can't insert (`can_post()`).
- Issues: members insert while `website_issue_reporting` is on and read their own while `my_reported_issues` is on. Staff read all with `issues.read.all` while `issue_management` is on, and the Owner always can.
- Attachments: insert only on your own issue while `issue_attachments` is on.
- Internal notes: staff only. Prayer journals, Saved Seeds and Bible studies: owner only (no staff policy).
- Staff grants: only the Owner inserts (`staff_permissions_grant`, recording themselves as `granted_by`) or deletes (`staff_permissions_revoke`).
- Beta invitations: read with `beta.manage`; written only through the functions above.
- Audit logs: read with `audit.read`. No client insert policy, so only server code writes them.

## Changing the schema

`0001_initial_schema.sql` was corrected in place during the December 2026 cleanup and closed beta work, before it was first applied. Once it has been applied anywhere, add a new numbered migration instead; never edit an applied one. Review destructive changes (drops, type changes) for impact first, back up before applying, and include a rollback migration. Demo/fictional data is never loaded into shared environments.
