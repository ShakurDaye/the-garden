// @ts-check
/**
 * Central permission registry. Every protected operation names one of these keys.
 * Feature flags never grant permissions; they only switch features on or off.
 */

/** @type {Readonly<Record<string,string>>} */
export const PERMISSIONS = Object.freeze({
  'users.read': 'View member accounts',
  'users.manage': 'Change member accounts',
  'staff.manage': 'Grant or remove staff permissions',
  'moderation.review': 'Review reported and flagged content',
  'moderation.suspend': 'Restrict or suspend accounts',
  'moderation.ban': 'Permanently ban accounts (after human review)',
  'issues.read.own': 'View issues you reported',
  'issues.read.all': 'View every reported issue',
  'issues.create': 'Report a website issue',
  'issues.manage': 'Change issue status, priority and severity',
  'issues.assign': 'Assign issues to staff',
  'issues.verify': 'Record QA verification results',
  'issues.close': 'Close issues',
  'features.read': 'View feature flag configuration',
  'features.manage': 'Change feature flags in Development, QA and Staging',
  'features.manage.production': 'Change feature flags in Production',
  'audit.read': 'View audit and application logs',
  'analytics.read': 'View platform statistics in the Owner Control Center',
  'beta.manage': 'Invite beta testers and manage their access',
  'brand.manage': 'View and download The Garden brand assets',
});

/** @typedef {'owner'|'developer'|'administrator'|'moderator'|'member'} Role */

/**
 * Default permissions per role. Extra permissions for an individual staff member are
 * stored as data (state `grants`), never hard-coded per person.
 * @type {Readonly<Record<Role,{label:string,permissions:readonly string[]}>>}
 */
export const ROLES = Object.freeze({
  owner: { label: 'Owner', permissions: Object.keys(PERMISSIONS) },
  administrator: {
    label: 'Administrator',
    permissions: [
      'users.read',
      'moderation.review',
      'moderation.suspend',
      'issues.create',
      'issues.read.own',
      'issues.read.all',
      'issues.manage',
      'issues.assign',
      'issues.verify',
      'issues.close',
      'audit.read',
    ],
  },
  // Developers run Feature Management (non-production) and investigate defects.
  // Production flag changes need the Owner, or a per-developer grant from the Owner.
  developer: {
    label: 'Developer',
    permissions: [
      'issues.create',
      'issues.read.own',
      'issues.read.all',
      'issues.manage',
      'features.read',
      'features.manage',
      'audit.read',
    ],
  },
  // Moderators do not automatically receive Issue Management permissions.
  moderator: {
    label: 'Moderator',
    permissions: ['moderation.review', 'moderation.suspend', 'issues.create', 'issues.read.own'],
  },
  member: { label: 'Member', permissions: ['issues.create', 'issues.read.own'] },
});

/** Permissions the Owner may grant to an individual staff member, by role. */
export const GRANTABLE = Object.freeze({
  developer: Object.freeze(['features.manage.production']),
  // staff.manage stays Owner-only: granting it would let others hand out permissions (audit H-3).
  administrator: Object.freeze(['moderation.ban']),
});
