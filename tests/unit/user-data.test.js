import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S } from '../../src/lib/store.js';
import { userData, mine, migrateLegacyUserData, adoptLegacyUserData } from '../../src/lib/user-data.js';
import { resetState, MEMBER, OTHER_MEMBER } from '../fixtures/state.js';

beforeEach(() => resetState());

test('each account has its own personal data (audit C-1)', () => {
  S.user = MEMBER();
  mine().prayers.push({ id: 'x', kind: 'Prayer', title: 'Hannah only', body: 'Private', ts: 1 });
  mine().follows.push('sampark');
  mine().saved.push('s1');
  S.user = OTHER_MEMBER();
  assert.ok(!mine().prayers.some((p) => p.title === 'Hannah only'), 'prayers are private');
  assert.ok(!mine().follows.includes('sampark'), 'connections are separate');
  assert.deepEqual(mine().saved, [], 'Saved Seeds are separate');
  assert.equal(userData('hannah').prayers.at(-1).title, 'Hannah only');
});

test('signed-out reads get defaults and never write to stored data', () => {
  resetState({ userData: {} });
  S.user = null;
  mine();
  assert.deepEqual(S.userData, {});
});

test('older shared data moves to the next account that signs in, nothing lost', () => {
  resetState({ userData: {} });
  // Simulate storage written by v0.4 (one shared copy per browser)
  S.prayers = [{ id: 'old', kind: 'Prayer', title: 'From before', body: 'b', ts: 1 }];
  S.follows = ['ruthadeyemi'];
  S.account = { status: 'Warned' };
  S.appeals = [{ id: 'a1', what: 'Account status: Warned', ts: 1, state: 'Submitted' }];
  S.seeds[0].amened = true;
  S.seeds[1].saved = true;
  S.user = null;
  assert.equal(migrateLegacyUserData(), true);
  assert.equal('prayers' in S, false);
  assert.equal('amened' in S.seeds[0], false);
  S.user = MEMBER();
  adoptLegacyUserData();
  const d = userData('hannah');
  assert.equal(d.prayers[0].title, 'From before');
  assert.deepEqual(d.follows, ['ruthadeyemi']);
  assert.equal(d.accountStatus, 'Warned');
  assert.deepEqual(d.amened, [S.seeds[0].id]);
  assert.deepEqual(d.saved, [S.seeds[1].id]);
  assert.equal(S.appeals[0].user, 'hannah');
  assert.equal(S.legacyUserData, undefined);
  assert.equal(migrateLegacyUserData(), false, 'runs once');
});

test('an account that already has data is not overwritten by older shared data', () => {
  userData('hannah').prayers = [{ id: 'mine', title: 'Mine' }];
  S.prayers = [{ id: 'old', title: 'Old' }];
  S.user = MEMBER();
  migrateLegacyUserData();
  assert.equal(userData('hannah').prayers[0].id, 'mine');
});
