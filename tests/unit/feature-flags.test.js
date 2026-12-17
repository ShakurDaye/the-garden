import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S } from '../../src/lib/store.js';
import {
  evaluateFlag,
  isEnabled,
  changeFlag,
  rollbackFlag,
  setEmergencyOverride,
  rolloutBucket,
} from '../../src/lib/feature-flags.js';
import { resetState, OWNER, ADMIN, MEMBER, MODERATOR, DEVELOPER } from '../fixtures/state.js';

beforeEach(() => resetState());
const off = (key, env = 'production', reason = 'Testing a change') =>
  changeFlag(OWNER(), { key, env, patch: { enabled: false }, reason });

test('implemented flags start enabled; unimplemented integration stays off', () => {
  assert.equal(isEnabled('website_issue_reporting', { user: MEMBER() }), true);
  const ev = evaluateFlag('issue_external_integration', { user: OWNER() });
  assert.deepEqual(ev, { enabled: false, reason: 'Not implemented yet' });
});

test('unknown flag keys evaluate off', () => {
  assert.equal(isEnabled('does_not_exist'), false);
});

test('environments are isolated', () => {
  off('website_issue_reporting', 'staging');
  assert.equal(isEnabled('website_issue_reporting', { user: MEMBER(), env: 'staging' }), false);
  assert.equal(isEnabled('website_issue_reporting', { user: MEMBER(), env: 'production' }), true);
});

test('dependencies: attachments follow issue reporting', () => {
  off('website_issue_reporting');
  const ev = evaluateFlag('issue_attachments', { user: MEMBER() });
  assert.equal(ev.enabled, false);
  assert.match(ev.reason, /Requires Website Issue Reporting/);
});

test('role targeting and deterministic rollout', () => {
  changeFlag(OWNER(), {
    key: 'issue_notifications',
    env: 'production',
    patch: { targeting: { mode: 'roles', roles: ['administrator'], users: [] } },
    reason: 'Staff pilot first',
  });
  assert.equal(isEnabled('issue_notifications', { user: ADMIN() }), true);
  assert.equal(isEnabled('issue_notifications', { user: MEMBER() }), false);
  assert.equal(rolloutBucket('k', 'hannah'), rolloutBucket('k', 'hannah'));
  changeFlag(OWNER(), {
    key: 'issue_notifications',
    env: 'production',
    patch: { targeting: { mode: 'all', roles: [], users: [] }, rollout: 0 },
    reason: 'Pause rollout',
  });
  assert.equal(isEnabled('issue_notifications', { user: MEMBER() }), false);
});

test('only the Owner and Developers can change flags; Production needs the Owner or a grant', () => {
  const change = (who, env) =>
    changeFlag(who, { key: 'issue_kanban_board', env, patch: { enabled: false }, reason: 'Permission test' });
  assert.throws(() => change(ADMIN(), 'staging'), /permission/);
  assert.throws(() => change(MODERATOR(), 'staging'), /permission/);
  change(DEVELOPER(), 'staging');
  assert.equal(isEnabled('issue_kanban_board', { user: DEVELOPER(), env: 'staging' }), false);
  assert.throws(() => change(DEVELOPER(), 'production'), /permission/);
  S.grants = { devlena: ['features.manage.production'] };
  change(DEVELOPER(), 'production');
  assert.equal(isEnabled('issue_kanban_board', { user: DEVELOPER() }), false);
});

test('changes need a reason, validate issue IDs, are recorded in history and audit', () => {
  assert.throws(
    () => changeFlag(OWNER(), { key: 'issue_kanban_board', env: 'production', patch: { enabled: false }, reason: '' }),
    /highlighted/,
  );
  assert.throws(
    () =>
      changeFlag(OWNER(), {
        key: 'issue_kanban_board',
        env: 'production',
        patch: { enabled: false },
        reason: 'Linked change',
        issueId: 'GRD-9999',
      }),
    /highlighted/,
  );
  const h = changeFlag(OWNER(), {
    key: 'issue_kanban_board',
    env: 'production',
    patch: { enabled: false },
    reason: 'Board bug',
    issueId: 'GRD-0001',
  });
  assert.equal(h.issueId, 'GRD-0001');
  assert.equal(S.flagHistory.length, 1);
  const a = S.audit.at(-1);
  assert.equal(a.action, 'feature_flag.updated');
  assert.equal(a.issueId, 'GRD-0001');
  assert.equal(S.flagState.production.issue_kanban_board.updatedBy, 'gardenowner');
});

test('cannot enable an unimplemented feature', () => {
  assert.throws(
    () =>
      changeFlag(OWNER(), {
        key: 'issue_external_integration',
        env: 'production',
        patch: { enabled: true },
        reason: 'Turn on',
      }),
    /highlighted/,
  );
});

test('rollback restores the previous configuration as a new recorded change', () => {
  const h = off('issue_kanban_board');
  rollbackFlag(OWNER(), h.id, 'Fix confirmed');
  assert.equal(isEnabled('issue_kanban_board', { user: OWNER() }), true);
  assert.equal(S.flagHistory.length, 2);
  assert.match(S.flagHistory[1].reason, /Rollback of FH-0001/);
});

test('emergency override switches a flag off everywhere and is owner-only', () => {
  assert.throws(() => setEmergencyOverride(ADMIN(), 'issue_kanban_board', true, 'Emergency'), /Owner/);
  setEmergencyOverride(OWNER(), 'issue_kanban_board', true, 'Severe defect');
  assert.equal(isEnabled('issue_kanban_board', { user: OWNER(), env: 'qa' }), false);
  setEmergencyOverride(OWNER(), 'issue_kanban_board', false, 'Defect fixed');
  assert.equal(isEnabled('issue_kanban_board', { user: OWNER() }), true);
});
