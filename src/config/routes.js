// @ts-check
/**
 * Central route table. Every view's access rule lives here and is enforced by
 * src/lib/route-guard.js before the view renders. Hidden links are never the only protection:
 * the services behind each view re-check permissions and flags on every operation.
 *
 * access:
 *   'public'  anyone, signed in or not
 *   'account' requires a signed-in account (there is no guest access)
 */

/**
 * @typedef {Object} RouteRule
 * @property {string} title
 * @property {'public'|'account'} access
 * @property {string} [permission]
 * @property {string} [flag]
 * @property {boolean} [ownerKeepsAccess]  Owner essential access when the flag is off
 * @property {boolean} [hashArg]           The route's argument is safe to put in the URL hash
 */

/** @type {Readonly<Record<string,RouteRule>>} */
export const ROUTES = Object.freeze({
  landing: { title: 'Welcome', access: 'public' },
  login: { title: 'Log in', access: 'public' },
  register: { title: 'Create account', access: 'public', hashArg: true },
  'owner-setup': { title: 'Set up the Owner account', access: 'public' },
  'reset-password': { title: 'Reset your password', access: 'public' },
  guidelines: { title: 'Community Guidelines', access: 'public' },
  brand: { title: 'Brand assets', access: 'account', permission: 'brand.manage' },

  home: { title: 'Home', access: 'account' },
  feed: { title: 'Garden Feed', access: 'account' },
  explore: { title: 'Explore', access: 'account' },
  study: { title: 'Bible Study', access: 'account' },
  lesson: { title: 'Lesson', access: 'account' },
  devotionals: { title: 'Devotionals', access: 'account' },
  circles: { title: 'Fellowship Circles', access: 'account' },
  circle: { title: 'Fellowship Circle', access: 'account' },
  seed: { title: 'Seed', access: 'account' },
  profile: { title: 'Profile', access: 'account' },
  prayer: { title: 'Prayer Closet', access: 'account' },
  notifications: { title: 'Notifications', access: 'account' },
  saved: { title: 'Saved Seeds', access: 'account' },
  settings: { title: 'Settings', access: 'account' },

  'report-issue': {
    title: 'Report an Issue',
    access: 'account',
    permission: 'issues.create',
    flag: 'website_issue_reporting',
  },
  'my-issues': {
    title: 'My Reported Issues',
    access: 'account',
    permission: 'issues.read.own',
    flag: 'my_reported_issues',
  },
  'my-issue': {
    title: 'Reported issue',
    access: 'account',
    permission: 'issues.read.own',
    flag: 'my_reported_issues',
    hashArg: true,
  },

  moderation: { title: 'Moderation', access: 'account', permission: 'moderation.review' },
  'admin-issues': {
    title: 'Issue Management',
    access: 'account',
    permission: 'issues.read.all',
    flag: 'issue_management',
    ownerKeepsAccess: true,
  },
  'admin-issue': {
    title: 'Issue details',
    access: 'account',
    permission: 'issues.read.all',
    flag: 'issue_management',
    ownerKeepsAccess: true,
    hashArg: true,
  },
  'feature-management': { title: 'Feature Management', access: 'account', permission: 'features.read' },
  'audit-logs': { title: 'Audit Logs', access: 'account', permission: 'audit.read' },
  owner: { title: 'Owner Control Center', access: 'account', permission: 'analytics.read' },
});

/** Views that render without the signed-in app shell. */
export const STANDALONE_VIEWS = Object.freeze(['landing', 'login', 'register', 'owner-setup', 'reset-password']);
