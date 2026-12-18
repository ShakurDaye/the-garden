// @ts-check
/**
 * Owner Control Center statistics, calculated from stored records only. Nothing is estimated,
 * sampled or generated: an empty platform shows zeros. Each metric carries its definition, which
 * docs/owner-analytics.md repeats. Production: one SQL function (`owner_metrics()`) over the same tables.
 */
import { S } from '../../lib/store.js';
import { requirePermission } from '../../lib/auth/permissions.js';
import { flagConfig } from '../../lib/feature-flags.js';
import { FLAG_DEFINITIONS } from '../../config/feature-flags.js';
import { ENVIRONMENT_LABELS } from '../../config/environment.js';
import { NON_DEFECT_CLOSURES } from '../issue-reporting/issue.schema.js';

const DAY_MS = 24 * 60 * 60 * 1000;
export const ACTIVE_WINDOW_DAYS = 30;
export const NEW_WINDOW_DAYS = 7;

/** @typedef {{key:string, label:string, value:number, definition:string}} Metric */

/**
 * @param {any} actor
 * @param {number} [now]
 * @returns {{groups: {title:string, metrics: Metric[]}[]}}
 */
export function ownerMetrics(actor, now = Date.now()) {
  requirePermission(actor, 'analytics.read');
  const accounts = Object.values(S.accounts || {});
  const status = (/** @type {any} */ a) => S.userData?.[a.username]?.accountStatus || 'Active';
  const seeds = S.seeds || [];
  const originals = seeds.filter((s) => !s.share && s.status === 'live');
  const issues = S.issues || [];
  const env = S.env;
  const flagOn = FLAG_DEFINITIONS.filter((d) => flagConfig(d.key, env)?.enabled).length;

  /** @type {(key:string,label:string,value:number,definition:string)=>Metric} */
  const m = (key, label, value, definition) => ({ key, label, value, definition });
  return {
    groups: [
      {
        title: 'People',
        metrics: [
          m('users_total', 'Registered users', accounts.length, 'Every account, including staff.'),
          m(
            'users_active',
            `Active users (${ACTIVE_WINDOW_DAYS} days)`,
            accounts.filter((a) => a.lastSignIn && now - a.lastSignIn <= ACTIVE_WINDOW_DAYS * DAY_MS).length,
            `Accounts that signed in or registered in the last ${ACTIVE_WINDOW_DAYS} days.`,
          ),
          m(
            'users_new',
            `New registrations (${NEW_WINDOW_DAYS} days)`,
            accounts.filter((a) => a.joined && now - a.joined <= NEW_WINDOW_DAYS * DAY_MS).length,
            `Accounts created in the last ${NEW_WINDOW_DAYS} days.`,
          ),
          m(
            'journey_new',
            'New Believers',
            accounts.filter((a) => a.journey === 'new').length,
            'Accounts whose journey is New Believer.',
          ),
          m(
            'journey_disciple',
            'Disciples of Christ',
            accounts.filter((a) => a.journey === 'disciple').length,
            'Accounts whose journey is Disciple of Christ.',
          ),
          m(
            'staff_admins',
            'Administrators',
            accounts.filter((a) => a.role === 'administrator').length,
            'Accounts with the Administrator role.',
          ),
          m(
            'staff_mods',
            'Moderators',
            accounts.filter((a) => a.role === 'moderator').length,
            'Accounts with the Moderator role.',
          ),
        ],
      },
      {
        title: 'Community',
        metrics: [
          m(
            'seeds_published',
            'Published Seeds',
            originals.length,
            'Seeds that passed moderation and are live (shares not counted).',
          ),
          m(
            'amens',
            'Amen reactions',
            originals.reduce((n, s) => n + (s.amens || 0), 0),
            'Amens currently on published Seeds.',
          ),
          m(
            'replies',
            'Cloud Replies',
            originals.reduce(
              (n, s) => n + (s.replies || []).filter((/** @type {any} */ r) => r.status !== 'held').length,
              0,
            ),
            'Published replies on published Seeds.',
          ),
          m('reposts', 'Reposts', seeds.filter((s) => s.share).length, 'Shares of a Seed (Share a Seed).'),
        ],
      },
      {
        title: 'Safety and quality',
        metrics: [
          m('issues_total', 'Reported website issues', issues.length, 'Every issue submitted through Report an Issue.'),
          m(
            'issues_confirmed',
            'Confirmed defects',
            issues.filter((i) => i.status !== 'New' && !NON_DEFECT_CLOSURES.includes(i.status)).length,
            "Issues triaged past New, excluding Won't Fix and Duplicate.",
          ),
          m(
            'mod_pending',
            'Pending moderation reports',
            (S.modQueue || []).filter((q) => q.state === 'pending').length,
            'Reports and flags waiting for review.',
          ),
          m(
            'suspended',
            'Suspended accounts',
            accounts.filter((a) => status(a) === 'Temporarily Suspended').length,
            'Accounts currently Temporarily Suspended.',
          ),
          m(
            'banned',
            'Banned accounts',
            accounts.filter((a) => status(a) === 'Permanently Banned').length,
            'Accounts currently Permanently Banned.',
          ),
        ],
      },
      {
        title: `Feature flags (${ENVIRONMENT_LABELS[env] || env})`,
        metrics: [
          m('flags_on', 'Enabled feature flags', flagOn, 'Flags switched on in this environment’s configuration.'),
          m(
            'flags_off',
            'Disabled feature flags',
            FLAG_DEFINITIONS.length - flagOn,
            'Flags switched off in this environment’s configuration.',
          ),
        ],
      },
    ],
  };
}

/**
 * Count timestamps per day for the last `days` days, oldest first.
 * @param {number[]} times @param {number} [days] @param {number} [now]
 */
export function bucketByDay(times, days = 14, now = Date.now()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const first = start.getTime() - (days - 1) * DAY_MS;
  const buckets = Array.from({ length: days }, (_, i) => ({ day: first + i * DAY_MS, count: 0 }));
  for (const t of times) {
    if (!t || t < first) continue;
    const i = Math.floor((t - first) / DAY_MS);
    if (buckets[i]) buckets[i].count++;
  }
  return buckets;
}

/**
 * Registrations per day for the last `days` days, oldest first. Real `joined` dates only.
 * @param {any} actor @param {number} [days] @param {number} [now]
 */
export function registrationsByDay(actor, days = 14, now = Date.now()) {
  requirePermission(actor, 'analytics.read');
  return bucketByDay(
    Object.values(S.accounts || {}).map((a) => a.joined),
    days,
    now,
  );
}
