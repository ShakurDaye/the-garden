import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S } from '../../src/lib/store.js';
import { userData } from '../../src/lib/user-data.js';
import {
  createSeed,
  updateSeed,
  deleteSeed,
  toggleAmen,
  toggleSave,
  shareSeed,
  unshareSeed,
  addReply,
  findSeed,
  hasShared,
  savedSeeds,
  seedInputErrors,
} from '../../src/features/seeds/seeds.service.js';
import { resetState, MEMBER, OTHER_MEMBER } from '../fixtures/state.js';

beforeEach(() => resetState());
const input = (extra = {}) => ({
  t: 'Grateful today.',
  cat: 'Reflection',
  ref: '',
  img: null,
  status: 'live',
  ...extra,
});

test('validation: text, length, category and Scripture reference', () => {
  assert.deepEqual(Object.keys(seedInputErrors({ t: '', cat: '', ref: 'Johnn 3:16' })).sort(), ['cat', 'ref', 't']);
  assert.ok(seedInputErrors({ t: 'x'.repeat(501), cat: 'Reflection', ref: '' }).t);
  assert.deepEqual(seedInputErrors({ t: 'ok', cat: 'Reflection', ref: 'John 3:16' }), {});
});

test('only the author can edit or delete a Seed (audit C-2)', () => {
  const seed = createSeed(MEMBER(), input());
  assert.throws(() => updateSeed(OTHER_MEMBER(), seed.id, input({ t: 'Hijacked' })), /only change your own/);
  assert.throws(() => deleteSeed(OTHER_MEMBER(), seed.id), /only change your own/);
  assert.throws(() => deleteSeed(OTHER_MEMBER(), 's1'), /only change your own/, 'sample Seed by graceinbloom');
  assert.ok(findSeed('s1'));
  updateSeed(MEMBER(), seed.id, input({ t: 'Edited' }));
  assert.equal(findSeed(seed.id).t, 'Edited');
  deleteSeed(MEMBER(), seed.id);
  assert.equal(findSeed(seed.id), undefined);
});

test('signed-out visitors cannot write', () => {
  assert.throws(() => createSeed(null, input()), /log in/);
  assert.throws(() => toggleAmen(null, 's1'), /log in/);
});

test('restricted accounts cannot post, reply or share, even by direct call (audit H-2)', () => {
  userData('hannah').accountStatus = 'Posting Restricted';
  assert.throws(() => createSeed(MEMBER(), input()), /cannot post/);
  assert.throws(() => addReply(MEMBER(), 's1', { t: 'Hi', status: 'live' }), /cannot post/);
  assert.throws(() => shareSeed(MEMBER(), 's1'), /cannot post/);
  // Amens and saves are still allowed while posting is restricted
  assert.equal(toggleAmen(MEMBER(), 's1'), true);
  assert.equal(toggleSave(MEMBER(), 's1'), true);
  userData('hannah').accountStatus = 'Temporarily Suspended';
  assert.throws(() => toggleAmen(MEMBER(), 's2'), /cannot react/);
});

test('Amens are per account and never double-count', () => {
  const before = findSeed('s1').amens;
  toggleAmen(MEMBER(), 's1');
  toggleAmen(OTHER_MEMBER(), 's1');
  assert.equal(findSeed('s1').amens, before + 2);
  toggleAmen(MEMBER(), 's1');
  assert.equal(findSeed('s1').amens, before + 1);
  assert.deepEqual(userData('hannah').amened, []);
  assert.deepEqual(userData('newleaf').amened, ['s1']);
});

test('Saved Seeds are private to each account', () => {
  toggleSave(MEMBER(), 's3');
  S.user = MEMBER();
  assert.deepEqual(
    savedSeeds().map((s) => s.id),
    ['s3'],
  );
  S.user = OTHER_MEMBER();
  assert.deepEqual(savedSeeds(), []);
});

test('sharing: once per account, keeps the author, undo removes only your share', () => {
  shareSeed(MEMBER(), 's1', 'So true');
  shareSeed(OTHER_MEMBER(), 's1');
  assert.throws(
    () => shareSeed(MEMBER(), 's1'),
    (e) => /already shared/.test(e.fields.share),
  );
  S.user = MEMBER();
  assert.equal(hasShared('s1'), true);
  const count = findSeed('s1').sharesN;
  unshareSeed(MEMBER(), 's1');
  assert.equal(hasShared('s1'), false);
  assert.equal(findSeed('s1').sharesN, count - 1);
  S.user = OTHER_MEMBER();
  assert.equal(hasShared('s1'), true, 'the other share is untouched');
  assert.equal(findSeed('s1').a, 'graceinbloom');
});
