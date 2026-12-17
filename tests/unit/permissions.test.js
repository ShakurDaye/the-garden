import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S } from '../../src/lib/store.js';
import { can, roleOf, requirePermission } from '../../src/lib/auth/permissions.js';
import { changeFlag } from '../../src/lib/feature-flags.js';
import { resetState, OWNER, ADMIN, MODERATOR, MEMBER, DEVELOPER } from '../fixtures/state.js';

beforeEach(() => resetState());

test('roles come from account data and default to member', () => {
  assert.equal(roleOf(OWNER()), 'owner');
  assert.equal(roleOf({ username: 'x' }), 'member');
  assert.equal(roleOf({ username: 'x', role: 'superuser' }), 'member');
});

test('owner holds every permission', () => {
  for (const p of ['issues.read.all', 'features.manage', 'audit.read', 'moderation.ban'])
    assert.equal(can(OWNER(), p), true, p);
});

test('moderators do not receive Issue Management permissions', () => {
  assert.equal(can(MODERATOR(), 'moderation.review'), true);
  assert.equal(can(MODERATOR(), 'issues.read.all'), false);
  assert.equal(can(MODERATOR(), 'issues.manage'), false);
});

test('members can report and read only their own issues', () => {
  assert.equal(can(MEMBER(), 'issues.create'), true);
  assert.equal(can(MEMBER(), 'issues.read.own'), true);
  assert.equal(can(MEMBER(), 'issues.read.all'), false);
  assert.equal(can(null, 'issues.create'), false);
});

test('only the Owner and Developers can see Feature Management', () => {
  assert.equal(can(OWNER(), 'features.read'), true);
  assert.equal(can(DEVELOPER(), 'features.read'), true);
  assert.equal(can(ADMIN(), 'features.read'), false);
  assert.equal(can(MODERATOR(), 'features.read'), false);
  assert.equal(can(MEMBER(), 'features.read'), false);
});

test('Production flag changes: Owner always, developers only with a grant, members never', () => {
  assert.equal(can(OWNER(), 'features.manage.production'), true);
  assert.equal(can(DEVELOPER(), 'features.manage.production'), false);
  S.grants = { devlena: ['features.manage.production'], hannah: ['features.manage.production'] };
  assert.equal(can(DEVELOPER(), 'features.manage.production'), true);
  assert.equal(can(MEMBER(), 'features.manage.production'), false);
});

test('feature flags never grant permissions', () => {
  changeFlag(OWNER(), {
    key: 'issue_management',
    env: 'production',
    patch: { targeting: { mode: 'users', roles: [], users: ['hannah'] } },
    reason: 'Targeting test',
  });
  assert.equal(can(MEMBER(), 'issues.read.all'), false);
});

test('requirePermission distinguishes signed-out from forbidden', () => {
  assert.throws(() => requirePermission(null, 'issues.create'), /log in/);
  assert.throws(() => requirePermission(MEMBER(), 'issues.manage'), /permission/);
});
