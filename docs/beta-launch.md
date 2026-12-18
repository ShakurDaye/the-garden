# Closed beta launch guide

Where The Garden stands, and what still has to happen before invited testers use it.

## Status

| Area | Done | Still needed |
|---|---|---|
| Demonstration data | Removed from the app; tests use isolated fixtures ([data-cleanup.md](data-cleanup.md)) | — |
| Closed beta rules | Flags, invitation-only registration, fail-closed rules, Owner-only public registration, tester pause. In the app and in the database design, both tested | Run against the real database |
| Owner Control Center | Statistics and Beta Access Management | User Management, Staff Management, Emergency Controls, Maintenance Mode |
| **Shared, persistent data** | Database schema, row-level security and functions designed and tested on Postgres 16 | **Not connected.** The site still stores everything in each visitor's browser |

> **Do not invite testers until the database is connected.** Until then each tester would see only their own data, nobody would see anyone else, and their issue reports would never reach the Owner.

## Remaining simulated functionality

These work in the browser only and need the backend (Phase 2):

- Accounts and sign-in (non-secure password hash, no email verification, no real password reset email).
- All data storage: Seeds, reactions, replies, reposts, saved Seeds, connections, notifications, circles, study progress, Prayer Closet, issues and attachments, moderation, restrictions, flag configuration, audit history.
- Content moderation (a keyword check stands in for the AI service).
- Environments (the preview simulates Development, QA, Staging and Production in one browser).
- Invitation delivery (the Owner copies the link and sends it).

## Phase 2: connect Supabase

### What only you can do

1. **Create a Supabase project** at supabase.com (the free tier is enough for a closed beta). Use it as the **Staging** environment for the beta, so beta data never mixes with a future Production project.
2. Under **Project Settings → API**, copy the **Project URL** and the **anon public key**, and send them to me. The anon key is designed to be public. **Never share the `service_role` key** in chat or put it in the code.
3. Under **Authentication → Providers → Email**, keep email confirmation **on**.
4. Choose a real, monitored **security contact email** (shown on Report an Issue) and a **support email**.

### What I will do then

1. Set up the database. Build the one-paste setup file with `node scripts/build-supabase-setup.mjs staging > the-garden-setup.sql` (schema, reference data and the environment), then paste it into **Supabase → SQL Editor → New query** and click **Run**, once, on the empty project. It contains no people and no credentials.
2. In **Authentication → URL Configuration**, set the **Site URL** to `https://shakurdaye.github.io/the-garden/` and add it under **Redirect URLs**, so verification and password-reset emails link back to the site.
3. Add the Supabase client and replace browser storage, feature by feature, starting with accounts, issue reporting and attachments (private storage bucket), then Seeds, reactions, replies, reposts, connections, notifications, Prayer Closet, circles, study progress, moderation, flags and audit history.
4. Distinguish loading, empty, success, failure, unauthorized and disabled states on every screen, with retry and a reference number on failures.
5. Run the full test suite against a separate test project, never against the beta project.

### Setting up your Owner account (after the database is connected)

The app's one-time Owner setup screen is for the browser preview only. With the database, the Owner is assigned in the database, so nobody can claim it through the website:

1. In the Supabase **SQL editor**, run `select create_bootstrap_invitation();` and copy the code it returns (valid for 1 day).
2. In The Garden, register with that invitation code, using your own email and password.
3. Back in the SQL editor, run `select assign_first_owner('your_username');`. It refuses if an Owner already exists.

## Launch checklist

- [ ] Supabase project created; URL and anon key provided; `service_role` key kept private.
- [ ] Database connected and every feature saving to it; full test suite passing against a test project.
- [ ] Owner account assigned through the steps above.
- [ ] Security contact and support email set.
- [ ] Lessons, devotionals, FAQ and daily encouragement (`src/content/platform-content.js`) reviewed and approved, or switched off.
- [ ] Terms of Service and Privacy Policy written (both are placeholders today).
- [ ] Closed Beta Mode, Beta Invitations and New User Registration **on** in the beta environment; public registration stays closed.
- [ ] First invitations created and sent.
- [ ] You review the beta build and approve the release.
