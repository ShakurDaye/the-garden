import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { S, fresh, KEY, LEGACY_KEY } from '../../src/lib/store.js';
import { defaultUserData, userData } from '../../src/lib/user-data.js';
import { ownerMetrics, registrationsByDay } from '../../src/features/owner-control-center/analytics.service.js';
import { createInvitation } from '../../src/features/beta-access/beta-access.service.js';
import { registerAccount, deleteOwnAccount } from '../../src/features/authentication/auth.service.js';
import { createSeed, toggleAmen, addReply, shareSeed } from '../../src/features/seeds/seeds.service.js';
import { visibleNotifs } from '../../src/features/notifications/notifications.service.js';
import { cleanState, resetState, OWNER, ADMIN, MEMBER, OTHER_MEMBER } from '../fixtures/state.js';
import { DEMO_ACCOUNTS, USERS } from '../fixtures/demo-content.js';

const files = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });

test('the application starts with no accounts, content, issues or history', () => {
  const s = fresh();
  for (const k of [
    'seeds',
    'notifs',
    'issues',
    'audit',
    'flagHistory',
    'modQueue',
    'fellowshipCircles',
    'invitations',
    'appeals',
    'reports',
  ])
    assert.deepEqual(s[k], [], k);
  for (const k of ['accounts', 'userData', 'modStatuses', 'modViolations']) assert.deepEqual(s[k], {}, k);
  assert.equal(s.issueSeq, 0);
});

test('a new account starts with no sample prayers, goals, connections or saved verses', () => {
  const d = defaultUserData();
  for (const k of ['prayers', 'follows', 'goals', 'savedVerses', 'circles', 'amened', 'saved'])
    assert.deepEqual(d[k], [], k);
});

test('no fictional people, demo passwords or sample data appear anywhere in the application code', () => {
  const names = [
    ...Object.keys(DEMO_ACCOUNTS),
    ...Object.keys(USERS),
    'Garden123',
    'thegarden.example',
    'sampleSeeds',
    'sampleIssues',
    'demo-data',
    'demo-issues',
    'tests/fixtures',
  ];
  const offenders = [];
  for (const f of [...files('src'), 'index.html'])
    for (const n of names) if (readFileSync(f, 'utf8').includes(n)) offenders.push(`${f}: ${n}`);
  assert.deepEqual(offenders, []);
});

test('the old demo storage is not read, so demo data cannot come back', () => {
  assert.notEqual(KEY, LEGACY_KEY);
});

beforeEach(() => resetState());

test('Owner statistics are all zero on an empty platform', () => {
  cleanState({ accounts: { gardenowner: { ...OWNER(), pw: 'x' } } });
  const metrics = ownerMetrics(OWNER()).groups.flatMap((g) => g.metrics);
  for (const m of metrics.filter((x) => !['users_total', 'journey_disciple', 'flags_on', 'flags_off'].includes(x.key)))
    assert.equal(m.value, 0, m.key);
  assert.equal(metrics.find((m) => m.key === 'users_total').value, 1);
  assert.ok(
    metrics.every((m) => m.definition.length > 10),
    'every metric documents how it is calculated',
  );
});

test('Owner statistics count stored records exactly', () => {
  cleanState({ accounts: { gardenowner: { ...OWNER(), pw: 'x' } } });
  const inv = createInvitation(OWNER());
  const f = {
    first: 'A',
    last: 'B',
    username: 'abby',
    email: 'abby@example.com',
    password: 'Abcdefg1',
    password2: 'Abcdefg1',
    journey: 'new',
    tos: true,
    guidelines: true,
    invite: inv.code,
  };
  const abby = registerAccount(f);
  const seed = createSeed(OWNER(), { cat: 'Encouragement', t: 'Grace and peace to you all.', ref: '', status: 'live' });
  toggleAmen(abby, seed.id);
  addReply(abby, seed.id, { t: 'Amen to that.', status: 'live' });
  shareSeed(abby, seed.id, '');
  const v = Object.fromEntries(
    ownerMetrics(OWNER())
      .groups.flatMap((g) => g.metrics)
      .map((m) => [m.key, m.value]),
  );
  assert.deepEqual(
    {
      users: v.users_total,
      newB: v.journey_new,
      seeds: v.seeds_published,
      amens: v.amens,
      replies: v.replies,
      reposts: v.reposts,
      newRegs: v.users_new,
    },
    { users: 2, newB: 1, seeds: 1, amens: 1, replies: 1, reposts: 1, newRegs: 1 },
  );
  assert.equal(registrationsByDay(OWNER()).at(-1).count, 1);
});

test('only the Owner can read platform statistics', () => {
  assert.throws(() => ownerMetrics(ADMIN()), { code: 'forbidden' });
  assert.throws(() => ownerMetrics(MEMBER()), { code: 'forbidden' });
});

test('notifications come only from real activity by someone else, addressed to one person', () => {
  S.notifs = [];
  const seed = createSeed(MEMBER(), { cat: 'Encouragement', t: 'Thankful today.', ref: '', status: 'live' });
  toggleAmen(MEMBER(), seed.id);
  assert.equal(S.notifs.length, 0, 'no notification for your own Amen');
  toggleAmen(OTHER_MEMBER(), seed.id);
  addReply(OTHER_MEMBER(), seed.id, { t: 'Praying with you.', status: 'live' });
  assert.deepEqual(
    S.notifs.map((n) => [n.type, n.to, n.from]),
    [
      ['amen', 'hannah', 'newleaf'],
      ['reply', 'hannah', 'newleaf'],
    ],
  );
  S.user = OTHER_MEMBER();
  assert.equal(visibleNotifs().length, 0, 'other accounts never see them');
});

test('deleting your account removes only your account and content, and keeps counts true', () => {
  const seed = createSeed(MEMBER(), { cat: 'Encouragement', t: 'Hello Garden.', ref: '', status: 'live' });
  const theirs = createSeed(OTHER_MEMBER(), { cat: 'Encouragement', t: 'Hi Hannah.', ref: '', status: 'live' });
  toggleAmen(MEMBER(), theirs.id);
  userData('hannah').prayers.push({ id: 'x', title: 'Private', body: 'b', kind: 'Prayer', ts: 1 });
  const issuesBefore = S.issues.length;
  deleteOwnAccount(MEMBER());
  assert.equal(S.accounts.hannah, undefined);
  assert.equal(S.userData.hannah, undefined);
  assert.equal(
    S.seeds.find((s) => s.id === seed.id),
    undefined,
  );
  assert.equal(S.seeds.find((s) => s.id === theirs.id).amens, 0);
  assert.ok(S.accounts.newleaf, 'other accounts are untouched');
  assert.equal(S.issues.length, issuesBefore, 'reported issues stay on record');
  assert.throws(() => deleteOwnAccount(OWNER()), { code: 'forbidden' });
});
