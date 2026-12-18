import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S } from '../../src/lib/store.js';
import { changeFlag, isEnabled } from '../../src/lib/feature-flags.js';
import { helpMenuItems, showHelpButton, adminItems } from '../../src/components/navigation/nav-items.js';
import { listIssues } from '../../src/features/issue-management/issue-management.service.js';
import { listMyIssues } from '../../src/features/issue-reporting/issue-reporting.service.js';
import { resetState, OWNER, ADMIN, MEMBER, MODERATOR } from '../fixtures/state.js';

beforeEach(() => resetState());
const setFlag = (key, enabled) =>
  changeFlag(OWNER(), { key, env: 'production', patch: { enabled }, reason: 'Navigation test' });
const asUser = (u) => (S.user = u);
const options = () => helpMenuItems().map(([view]) => view);

test('Help & Support shows both options by default for members', () => {
  asUser(MEMBER());
  assert.deepEqual(options(), ['report-issue', 'my-issues']);
  assert.equal(showHelpButton(), true);
});

test('signed-out visitors see no Help & Support button', () => {
  S.user = null;
  assert.equal(showHelpButton(), false);
});

test('each option follows its own flag', () => {
  asUser(MEMBER());
  setFlag('website_issue_reporting', false);
  assert.deepEqual(options(), ['my-issues']);
  setFlag('website_issue_reporting', true);
  setFlag('my_reported_issues', false);
  assert.deepEqual(options(), ['report-issue']);
});

test('no empty menu: the button hides when both options are off', () => {
  asUser(MEMBER());
  setFlag('website_issue_reporting', false);
  setFlag('my_reported_issues', false);
  assert.deepEqual(options(), []);
  assert.equal(showHelpButton(), false);
});

test('turning Help & Support off hides the button only; pages, data and staff access stay', () => {
  asUser(MEMBER());
  setFlag('help_support_button', false);
  assert.equal(showHelpButton(), false);
  assert.equal(isEnabled('website_issue_reporting', { user: MEMBER() }), true);
  assert.equal(isEnabled('my_reported_issues', { user: MEMBER() }), true);
  assert.ok(listMyIssues(MEMBER()).length > 0);
  assert.equal(listIssues(OWNER()).length, 4);
  asUser(ADMIN());
  assert.ok(
    adminItems().some(([v]) => v === 'admin-issues'),
    'Issue Management stays in admin navigation',
  );
});

test('re-enabling Help & Support restores the button', () => {
  asUser(MEMBER());
  setFlag('help_support_button', false);
  setFlag('help_support_button', true);
  assert.equal(showHelpButton(), true);
});

test('moderators still cannot reach Issue Management from navigation', () => {
  asUser(MODERATOR());
  assert.ok(!adminItems().some(([v]) => v === 'admin-issues'));
  assert.deepEqual(options(), ['report-issue', 'my-issues']);
});
