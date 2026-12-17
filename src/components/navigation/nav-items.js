// @ts-check
/**
 * Navigation entries that depend on permissions and feature flags.
 * Showing a link is a convenience only; the route guard and services enforce access.
 */
import { S } from '../../lib/store.js';
import { can, isOwner } from '../../lib/auth/permissions.js';
import { isEnabled } from '../../lib/feature-flags.js';

/** @typedef {[view:string, label:string, icon:string]} NavItem */

/** @returns {NavItem[]} */
export function memberIssueItems() {
  const u = S.user;
  if (!u) return [];
  /** @type {NavItem[]} */
  const items = [];
  if (can(u, 'issues.create') && isEnabled('website_issue_reporting', { user: u }))
    items.push(['report-issue', 'Report an Issue', 'flag']);
  if (can(u, 'issues.read.own') && isEnabled('my_reported_issues', { user: u }))
    items.push(['my-issues', 'My Reported Issues', 'list']);
  return items;
}

/** @returns {NavItem[]} */
export function adminItems() {
  const u = S.user;
  if (!u) return [];
  /** @type {NavItem[]} */
  const items = [];
  if (can(u, 'moderation.review')) items.push(['moderation', 'Moderation', 'shield']);
  if (can(u, 'issues.read.all') && (isEnabled('issue_management', { user: u }) || isOwner(u)))
    items.push(['admin-issues', 'Issue Management', 'bug']);
  if (can(u, 'features.read')) items.push(['feature-management', 'Feature Management', 'toggle']);
  if (can(u, 'audit.read')) items.push(['audit-logs', 'Audit Logs', 'log']);
  return items;
}
