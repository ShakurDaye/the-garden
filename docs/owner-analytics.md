# Owner Control Center statistics

Every number is counted from stored records at the moment the page opens. Nothing is estimated, sampled or generated. An empty platform shows zero. If the numbers can't be calculated, the page says they are unavailable (with a reference number) instead of showing zero.

Preview: `src/features/owner-control-center/analytics.service.js`. Production: `owner_metrics()` in `supabase/migrations/0001_initial_schema.sql`. Both need `analytics.read` (Owner only).

| Metric | How it is calculated |
|---|---|
| Registered users | Every account, including staff (`profiles`). |
| Active users (30 days) | Accounts that signed in or registered in the last 30 days (`auth.users.last_sign_in_at`). |
| New registrations (7 days) | Accounts created in the last 7 days. |
| New Believers | Accounts whose journey is New Believer. |
| Disciples of Christ | Accounts whose journey is Disciple of Christ. |
| Administrators | Accounts with the Administrator role. |
| Moderators | Accounts with the Moderator role. |
| Published Seeds | Seeds that passed moderation and are live. Shares are not counted. |
| Amen reactions | Amens on live Seeds. |
| Cloud Replies | Live replies on live Seeds. |
| Reposts | Live shares of a Seed (Share a Seed). |
| Reported website issues | Every issue submitted through Report an Issue. |
| Confirmed defects | Issues triaged past New, excluding Won't Fix and Duplicate. |
| Pending moderation reports | Reports and flags waiting for review. |
| Suspended accounts | Accounts currently Temporarily Suspended. |
| Banned accounts | Accounts currently Permanently Banned. |
| Enabled / disabled feature flags | Flags switched on / off in the active environment's configuration (emergency overrides are not counted). |

**Registrations chart:** accounts created on each of the last 14 days, by their creation date. It is replaced by a "Not enough data yet" message until at least 2 people have registered in that period.
