// @ts-check
/**
 * Collects each feature's views, click actions, form handlers, change/input handlers and
 * modal renderers in one place. Features never import the router; the router imports this.
 */
import * as global from './global.actions.js';
import * as shell from '../components/layout/shell.js';
import * as landing from '../features/landing/landing.view.js';
import * as auth from '../features/authentication/auth.view.js';
import * as seedCardActions from '../features/seeds/seed-actions.js';
import * as seedComposer from '../features/seeds/composer.view.js';
import * as seedThread from '../features/seeds/seed-thread.view.js';
import * as feed from '../features/garden-feed/feed.view.js';
import * as study from '../features/bible-study/study.view.js';
import * as devotionals from '../features/devotionals/devotionals.view.js';
import * as dashboards from '../features/dashboards/home.view.js';
import * as connections from '../features/connections/connections.actions.js';
import * as profiles from '../features/profiles/profile.view.js';
import * as saved from '../features/saved-seeds/saved.view.js';
import * as notifications from '../features/notifications/notifications.view.js';
import * as prayer from '../features/prayer-closet/prayer-closet.view.js';
import * as circles from '../features/fellowship-circles/circles.view.js';
import * as settings from '../features/settings/settings.view.js';
import * as guidelines from '../features/guidelines/guidelines.view.js';
import * as brand from '../features/branding/brand.view.js';
import * as moderation from '../features/moderation/moderation.view.js';
import * as issueReporting from '../features/issue-reporting/issue-reporting.view.js';
import * as issueManagement from '../features/issue-management/issue-management.view.js';
import * as featureManagement from '../features/feature-management/feature-management.view.js';
import * as auditLogs from '../features/audit-logs/audit-logs.view.js';
import * as helpSupport from '../components/navigation/help-support.js';
import * as betaNoticeModule from '../components/layout/beta-notice.js';
import * as ownerCenter from '../features/owner-control-center/owner-control-center.view.js';
import * as ownerRemote from '../features/owner-control-center/owner-remote.view.js';

const MODULES = [
  global,
  shell,
  landing,
  auth,
  seedCardActions,
  seedComposer,
  seedThread,
  feed,
  study,
  devotionals,
  dashboards,
  connections,
  profiles,
  saved,
  notifications,
  prayer,
  circles,
  settings,
  guidelines,
  brand,
  moderation,
  issueReporting,
  issueManagement,
  featureManagement,
  auditLogs,
  helpSupport,
  betaNoticeModule,
  ownerCenter,
  ownerRemote,
];

/** @param {'actions'|'forms'|'modals'|'changes'|'inputs'|'keydowns'} kind */
function merge(kind) {
  /** @type {Record<string, Function>} */
  const out = {};
  for (const m of MODULES) {
    const part = /** @type {any} */ (m)[kind];
    if (!part) continue;
    for (const [k, fn] of Object.entries(part)) {
      if (out[k]) throw new Error(`Duplicate ${kind} handler "${k}"`);
      out[k] = fn;
    }
  }
  return out;
}

export const ACTIONS = merge('actions');
export const FORMS = merge('forms');
export const MODALS = merge('modals');
export const CHANGES = merge('changes');
export const INPUTS = merge('inputs');
export const KEYDOWNS = merge('keydowns');

/** View name → render function. Access rules for each name live in config/routes.js. */
export const VIEWS = {
  landing: landing.landing,
  login: auth.login,
  register: auth.register,
  'owner-setup': auth.ownerSetup,
  'reset-password': auth.resetPassword,
  home: dashboards.home,
  feed: feed.feed,
  explore: feed.explore,
  study: study.study,
  lesson: study.lesson,
  devotionals: devotionals.devotionals,
  circles: circles.circles,
  circle: circles.circlePage,
  prayer: prayer.prayer,
  notifications: notifications.notifications,
  saved: saved.saved,
  profile: profiles.profilePage,
  settings: settings.settings,
  seed: seedThread.seedPage,
  guidelines: guidelines.guidelines,
  brand: brand.brand,
  moderation: moderation.moderation,
  'report-issue': issueReporting.reportIssue,
  'my-issues': issueReporting.myIssues,
  'my-issue': issueReporting.myIssue,
  'admin-issues': issueManagement.adminIssues,
  'admin-issue': issueManagement.adminIssue,
  'feature-management': featureManagement.featureManagement,
  'audit-logs': auditLogs.auditLogs,
  owner: ownerCenter.ownerControlCenter,
};
