# Security requirements

## Preview limitations (be explicit)

The browser preview is **not secure** and must not hold real data:

- Accounts, roles, flags, issues and logs live in the visitor's browser storage, and anyone can edit them with developer tools.
- Passwords use a non-cryptographic demo hash.
- Role checks, flag checks and moderation run in the browser.

The preview demonstrates *where* checks happen (services, route guard), not production-grade protection.

## Production requirements

- Authentication: Supabase Auth, email verification, rate limiting, secure session cookies.
- Authorization: `has_permission()` in RLS for every table, plus the same checks in server actions and route handlers. Never rely on hidden links.
- Feature flags evaluated on the server; the client receives results only.
- The service role key is used only in server code (`server-only` modules) and never shipped to browsers.
- All secrets in environment variables; `.env*` files are git-ignored except `.env.example`.
- Input validation on the server (Zod schemas mirroring `issue.schema.js`), output escaping in UI.
- Attachments: private storage bucket, MIME sniffing, size limits, virus scanning, signed URLs for staff.
- Diagnostics: allow-listed fields only; emails and query strings stripped.
- Logs: correlation IDs; tokens and secrets redacted; stack traces never shown to members.
- Audit log append-only (database trigger); written only by server code.
- Private data (Prayer Closet, Saved Seeds, Bible studies) has no staff access path.
- Restricted accounts are blocked at the database (`can_post()`), so direct API calls can't bypass restrictions.
- Security vulnerability reports go to the protected channel (`SECURITY_CONTACT_EMAIL`), which can't be switched off.
- Dependency scanning (`npm audit`) in CI; Dependabot recommended.

## Checks already in the preview's code

These run in the browser, so they are not protection, but they mirror what production must enforce:

- Seed edit, delete and un-share check the author; posting and interacting check account restrictions (`seeds.service.js`).
- Moderation actions check `MODERATION_ACTION_PERMISSION`; rules are Owner-only (`moderation.service.js`).
- Personal data is stored per account (`user-data.js`).
- Staff grants are Owner-only and limited to the grantable list (`setStaffGrant()`).
- Covered by `tests/e2e/test_security_regressions.py` and the unit tests.
