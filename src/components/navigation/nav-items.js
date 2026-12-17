// @ts-check
/**
 * Navigation entries that depend on permissions and feature flags.
 * Showing a link is a convenience only; the route guard and services enforce access.
 */
import { S } from '../../lib/store.js';
import { can, isOwner } from '../../lib/auth/permissions.js';
import { isEnabled } from '../../lib/feature-flags.js';

/** @typedef {[view:string, label:string, icon:string]} NavItem */

/**
 * Options in the Help & Support menu, each shown only when its own feature flag and the
 * member's permissions allow. The menu itself is controlled by `help_support_button`.
 * @returns {NavItem[]}
 */
export function helpMenuItems() {
  const u = S.user;
  if (!u || !isEnabled('help_support_button', { user: u })) return [];
  /** @type {NavItem[]} */
  const items = [];
  if (can(u, 'issues.create') && isEnabled('website_issue_reporting', { user: u }))
    items.push(['report-issue', 'Report an Issue', 'flag']);
  if (can(u, 'issues.read.own') && isEnabled('my_reported_issues', { user: u }))
    items.push(['my-issues', 'My Reported Issues', 'list']);
  return items;
}

/** The button is hidden whenever its menu would be empty. */
export const showHelpButton = () => helpMenuItems().length > 0;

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
