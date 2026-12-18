// @ts-check
/**
 * Navigation entries that depend on permissions and feature flags.
 * Showing a link is a convenience only; the route guard and services enforce access.
 */
import { S } from '../../lib/store.js';
import { can, isOwner } from '../../lib/auth/permissions.js';
import { isEnabled } from '../../lib/feature-flags.js';
import { T } from '../../config/branding.js';
import { V } from '../../lib/store.js';

/**
 * Main navigation, defined once. `mobile` gives the short label for the phone's bottom bar;
 * items without it are reached from the menu drawer on phones.
 * @type {readonly {view:string, label:string, icon:string, mobile?:string}[]}
 */
export const MEMBER_NAV = Object.freeze([
  { view: 'home', label: 'Home', icon: 'home', mobile: 'Home' },
  { view: 'feed', label: T.feed, icon: 'feed', mobile: 'Feed' },
  { view: 'explore', label: 'Explore', icon: 'explore', mobile: 'Explore' },
  { view: 'study', label: 'Bible Study', icon: 'study' },
  { view: 'devotionals', label: 'Devotionals', icon: 'devo' },
  { view: 'circles', label: T.groups, icon: 'circles' },
  { view: 'prayer', label: T.journal, icon: 'closet' },
  { view: 'notifications', label: 'Notifications', icon: 'bell', mobile: 'Alerts' },
  { view: 'saved', label: T.saved, icon: 'SavedSeedIcon' },
  { view: 'profile', label: 'Profile', icon: 'user', mobile: 'Profile' },
  { view: 'settings', label: 'Settings', icon: 'gear' },
]);

/** Detail pages highlight the section they belong to. */
const SECTION_OF = Object.freeze({
  seed: 'feed',
  lesson: 'study',
  circle: 'circles',
  'my-issue': 'my-issues',
  'admin-issue': 'admin-issues',
});

/** Is `view` the current section? Used by the sidebar, drawer and bottom bar alike. @param {string} view */
export function isActiveNav(view) {
  if (view === 'profile') return V.view === 'profile' && (!V.arg || V.arg === S.user?.username);
  return (SECTION_OF[/** @type {keyof typeof SECTION_OF} */ (V.view)] || V.view) === view;
}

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
  if (can(u, 'analytics.read')) items.push(['owner', 'Owner Control Center', 'home']);
  if (can(u, 'brand.manage')) items.push(['brand', 'Brand Assets', 'palette']);
  if (can(u, 'moderation.review')) items.push(['moderation', 'Moderation', 'shield']);
  if (can(u, 'issues.read.all') && (isEnabled('issue_management', { user: u }) || isOwner(u)))
    items.push(['admin-issues', 'Issue Management', 'bug']);
  if (can(u, 'features.read')) items.push(['feature-management', 'Feature Management', 'toggle']);
  if (can(u, 'audit.read')) items.push(['audit-logs', 'Audit Logs', 'log']);
  return items;
}
