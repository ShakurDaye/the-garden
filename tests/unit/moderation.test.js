import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S } from '../../src/lib/store.js';
import { requireModerationPermission, canPost, canInteract } from '../../src/features/moderation/moderation.service.js';
import { userData } from '../../src/lib/user-data.js';
import { resetState, OWNER, ADMIN, MODERATOR, MEMBER, DEVELOPER } from '../fixtures/state.js';

beforeEach(() => resetState());

test('members and developers cannot take any moderation action (audit H-1)', () => {
  for (const who of [MEMBER(), DEVELOPER()])
    for (const act of ['approve', 'warn', 'restrict', 'ban'])
      assert.throws(() => requireModerationPermission(who, act), /permission/);
});

test('moderators review and suspend but cannot ban', () => {
  for (const act of ['approve', 'remove', 'warn', 'restrict', 'suspend']) requireModerationPermission(MODERATOR(), act);
  assert.throws(() => requireModerationPermission(MODERATOR(), 'ban'), /permission/);
});

test('administrators need an Owner grant to ban; the Owner can do everything', () => {
  assert.throws(() => requireModerationPermission(ADMIN(), 'ban'), /permission/);
  S.grants = { joyadmin: ['moderation.ban'] };
  requireModerationPermission(ADMIN(), 'ban');
  for (const act of ['approve', 'suspend', 'ban']) requireModerationPermission(OWNER(), act);
});

test('unknown actions are refused', () => {
  assert.throws(() => requireModerationPermission(OWNER(), 'delete_everything'), /highlighted/);
});

test('restrictions are read per account', () => {
  userData('hannah').accountStatus = 'Posting Restricted';
  assert.equal(canPost(MEMBER()), false);
  assert.equal(canInteract(MEMBER()), true);
  assert.equal(canPost({ username: 'newleaf' }), true, 'other accounts unaffected');
});
