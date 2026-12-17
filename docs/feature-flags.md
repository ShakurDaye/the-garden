# Feature flags

Definitions (name, description, implemented, dependencies, safe default) live in `src/config/feature-flags.js` and in the `feature_flags` table. The current on/off state, rollout and targeting are stored **per environment** (`feature_flag_configs`).

Every check goes through one service: `src/lib/feature-flags.js` (`evaluateFlag`, `isEnabled`). In production the same evaluation runs on the server and in Postgres (`is_flag_enabled()`), and RLS policies use it.

## Evaluation order

1. Unknown key → off
2. Not implemented → off (cannot be switched on)
3. Emergency override → off in every environment
4. Environment configuration disabled → off
5. Targeting (everyone / roles / users) not matched → off
6. Rollout percentage (stable per-user bucket) not reached → off
7. Any dependency off → off

Flags **never grant permissions**. A member targeted by `issue_management` still cannot open it without `issues.read.all`.

## Access flags

| Key | Controls | Holds when off |
|---|---|---|
| `new_user_registration` | Whether new accounts can be created at all, including invited testers | Existing members keep signing in. |
| `closed_beta_mode` | Whether registration needs an approved invitation | Turning it off also turns `new_user_registration` off in the same environment, so the site never opens to the public by accident. |
| `beta_invitations` | Creating and accepting beta invitations | Testers who already have accounts keep signing in; while Closed Beta Mode is on, nobody new can register. |

Registration rules, enforced in `registrationMode()` (src/lib/feature-flags.js), the registration service and the database sign-up trigger:

- Registration off → closed for everyone, invited or not.
- Closed Beta Mode on → invitation required.
- Closed Beta Mode configured on but not fully on (emergency override, partial rollout or targeting) → closed, never public.
- Opening public registration (registration on while Closed Beta Mode is off) needs the **Owner**, even for a developer with Production rights.

## Issue Management flags

| Key | Controls | Depends on | Holds when off |
|---|---|---|---|
| `help_support_button` | Help & Support question-mark button and menu (navigation only) | — | Report an Issue and My Reported Issues keep working at their own links when their own flags allow; all issue data and staff access unaffected. The button also hides automatically when neither menu option is available. |
| `website_issue_reporting` | Report an Issue button, form and submission | — | All issues, attachments, notes, assignments, QA records preserved. Staff dashboard unaffected. Security channel stays open. Alternative support method shown. |
| `issue_management` | Staff dashboard | — | Owner keeps essential access. |
| `my_reported_issues` | Members' report history | — | Reports preserved. |
| `issue_attachments` | Uploads | `website_issue_reporting` | Text-only reports still work. |
| `issue_diagnostics` | Automatic technical details | `website_issue_reporting` | Manual reports still work; diagnostics are dropped, not rejected. |
| `issue_notifications` | Issue status notifications | — | — |
| `issue_qa_verification` | QA retest interface | `issue_management` | Defects still cannot be resolved or closed without a passing QA result (enforced by service and database trigger). |
| `issue_kanban_board` | Kanban view | `issue_management` | Backlog table stays available. |
| `issue_external_integration` | Azure DevOps / GitHub / Jira sync | `issue_management` | **Not implemented**: always off. |

Submitting an issue never switches a flag off automatically.

## Changing a flag

Who can see the page: **the Owner and Developers only.** Who can change flags: Developers in Development, QA and Staging; **Production** only the Owner, or a developer the Owner authorizes (`features.manage.production`, on the Feature Management page). This is enforced in the flag service and in the database's row-level security.

Every change needs a **reason** (5+ characters) and can be **linked to an issue ID** (`GRD-0001`). Each change:

- updates `updatedAt`, `updatedBy`, `reason` and `issueId` on the configuration
- appends to the flag history (before/after snapshot)
- writes `feature_flag.updated` to the audit log with the issue ID

**Rollback** restores the "before" snapshot of a history entry and is recorded as a new change. The **emergency override** (Owner only) switches a flag off everywhere and is audited.

## Not flaggable

Authentication, authorization, account restrictions, security enforcement, audit logging, error logging and Owner recovery are deliberately **not** feature flags.

## Adding a flag

1. Add the definition to `src/config/feature-flags.js` and to `supabase/seed.sql` (with `implemented: false` until verified).
2. Gate the route in `config/routes.js` and the service with `isEnabled`.
3. Add the flag to the owning feature in `src/config/feature-registry.js`.
4. Add unit and e2e tests for both states.
