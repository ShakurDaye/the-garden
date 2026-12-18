# Security requirements

## Preview limitations (be explicit)

The browser preview is **not secure** and must not hold real data:

- Accounts, roles, flags, issues and logs live in the visitor's browser storage, and anyone can edit them with developer tools.
- Passwords use a non-cryptographic hash (preview only).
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
- Registration is invitation-only while Closed Beta Mode is on, fails closed when the flags are ambiguous, and only the Owner can open it to the public (`beta-access.service.js`, `registrationMode()`).
- Invitation codes: 120 random bits from the browser's cryptographic generator, single-use, expiring; in production only their hash is stored.
- No credentials in the code: the Owner chooses their own password (preview) or is assigned in the database (production).
- Covered by `tests/e2e/test_security_regressions.py`, `tests/e2e/test_closed_beta.py`, the unit tests and the database tests.

## Access to pages

- No guest access: every page except Log in, Create account, the one-time Owner setup and the Community Guidelines requires a signed-in account (`src/lib/route-guard.js`). Direct URLs are checked the same way as menu links; signed-out visitors go to Log in.
- Brand Assets is Owner-only (`brand.manage`). On static hosting the logo artwork is part of the site itself; the page and any future downloadable originals need server-side authorization once the backend exists (a private storage bucket).

## Remaining security requirements before the beta

See [beta-launch.md](beta-launch.md): connect Supabase Auth (secure password storage, email verification, rate limiting), keep the `service_role` key out of the browser and the repository, set a real security contact, and test RLS against the real project.
