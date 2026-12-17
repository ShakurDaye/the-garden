# Issue reporting and management workflow

## Member

Members reach both pages from the **Help & Support** (question mark) button in the main navigation, below Settings. It's controlled by `help_support_button`. Each menu option follows its own flag, and the button hides when neither option is available. With the button off, the pages still work at `#report-issue` and `#my-issues` when their own flags allow.

1. **Report an Issue** (navigation, when `website_issue_reporting` is on): summary, kind of problem, where, impact, description, optional steps and expected/actual result. Optional attachments (`issue_attachments`) and technical details (`issue_diagnostics`, with a visible list of what's included).
2. Gets a tracking number such as **GRD-0005**.
3. **My Reported Issues** (`my_reported_issues`): issue cards with tracking number, status and latest team update, a status timeline and messages on each report, and a centred empty state with a Report an Issue button. Never internal notes, assignees or QA notes. Reports are visible only to the reporter and authorized staff (Owner, Administrators, Developers).
4. If Issue Notifications is on, the member is notified of status changes and replies.

When reporting is off, the page explains it, shows the alternative support method and the protected security channel, and refuses direct submissions.

## Staff (Owner, Administrators)

Issue Management (`issue_management`; the Owner always has access):

- **Backlog** table with filters (status, priority, assignee, search). It is always available.
- **Kanban board** (`issue_kanban_board`), with a "Move to" control on each card.
- **QA verification** queue (`issue_qa_verification`).
- **Issue details:** change status, priority, severity and assignee; message the reporter; internal notes; attachments; sanitized diagnostics; QA results; linked feature flags and flag changes; full history.

### Statuses

`New → Triaged → In Progress → Ready for QA → (QA Failed ↺) → Resolved → Closed`, or `Won't Fix` / `Duplicate`.

- **QA Pass** moves the issue to Resolved, and **QA Fail** moves it to QA Failed.
- **Resolved/Closed need a passing QA result.** This is enforced in the service and in a database trigger, even when the QA interface is off. `Won't Fix` and `Duplicate` need no QA.
- Any closing status (Resolved, Closed, Won't Fix, Duplicate) needs `issues.close`, and changing the assignee needs `issues.assign`. Developers can investigate and update but cannot close or reassign.

### Linking flags and defects

From an issue, "Change a flag for this issue" opens Feature Management with that issue pre-linked. Every flag change can carry an issue ID, which appears on the issue, in the flag history and in the audit log.

## Severity vs priority

**Severity** is the impact the reporter chose (staff may adjust it). **Priority** (P1–P4) is staff urgency.

## Security reports

Security vulnerabilities go to the protected channel in `src/config/support.js` (production: `SECURITY_CONTACT_EMAIL`). It is not a feature flag and stays available when reporting is off.
