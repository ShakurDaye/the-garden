import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S } from '../../src/lib/store.js';
import { changeFlag, registrationMode, setEmergencyOverride, isEnabled } from '../../src/lib/feature-flags.js';
import {
  createInvitation,
  revokeInvitation,
  invitationState,
  registrationAvailability,
  setTesterAccess,
  INVITATION_TTL_DAYS,
} from '../../src/features/beta-access/beta-access.service.js';
import {
  registerAccount,
  createOwnerAccount,
  signIn,
  ownerSetupAvailable,
} from '../../src/features/authentication/auth.service.js';
import { can } from '../../src/lib/auth/permissions.js';
import { cleanState, resetState, OWNER, ADMIN, DEVELOPER, MEMBER } from '../fixtures/state.js';

const PASSWORD = 'Tester1234';
const form = (extra = {}) => ({
  first: 'Test',
  last: 'Person',
  username: 'tester_' + Math.random().toString(36).slice(2, 7),
  email: `t${Math.random().toString(36).slice(2, 8)}@example.com`,
  password: PASSWORD,
  password2: PASSWORD,
  journey: 'new',
  tos: true,
  guidelines: true,
  ...extra,
});
const setFlag = (key, enabled, actor = OWNER()) =>
  changeFlag(actor, { key, env: 'production', patch: { enabled }, reason: 'Testing beta rules' });
const errorsOf = (fn) => {
  try {
    fn();
  } catch (e) {
    return { code: e.code, fields: e.fields };
  }
  return null;
};

beforeEach(() => resetState());

test('a new deployment is in closed beta: registration needs an invitation', () => {
  cleanState();
  assert.equal(registrationMode(), 'invite');
  assert.equal(registrationAvailability().mode, 'invite');
  const e = errorsOf(() => registerAccount(form()));
  assert.equal(e.code, 'validation');
  assert.match(e.fields.invite, /invitation code/);
  assert.equal(Object.keys(S.accounts).length, 0);
});

test('a valid invitation creates a Member account marked as a beta tester, and works once', () => {
  const inv = createInvitation(OWNER(), { email: 'friend@example.com' });
  const user = registerAccount(form({ invite: inv.code }));
  assert.equal(user.role, 'member');
  assert.equal(user.betaTester, true);
  assert.equal(user.pw, undefined, 'password hash is never returned');
  assert.equal(invitationState(inv), 'Accepted');
  assert.equal(can(user, 'issues.read.all'), false, 'testers get Member permissions only');
  const again = errorsOf(() => registerAccount(form({ invite: inv.code })));
  assert.match(again.fields.invite, /already been used/);
});

test('expired and revoked invitations are refused', () => {
  const expired = createInvitation(OWNER());
  expired.expiresAt = Date.now() - 1;
  assert.match(errorsOf(() => registerAccount(form({ invite: expired.code }))).fields.invite, /expired/);
  const revoked = createInvitation(OWNER());
  revokeInvitation(OWNER(), revoked.id);
  assert.match(errorsOf(() => registerAccount(form({ invite: revoked.code }))).fields.invite, /isn’t valid/);
  assert.match(errorsOf(() => registerAccount(form({ invite: 'made-up' }))).fields.invite, /isn’t valid/);
});

test('invitation codes are long, random and expire after the configured days', () => {
  const a = createInvitation(OWNER());
  const b = createInvitation(OWNER());
  assert.ok(a.code.length >= 24);
  assert.notEqual(a.code, b.code);
  assert.equal(a.expiresAt - a.createdAt, INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000);
});

test('only the Owner can invite or manage testers', () => {
  for (const actor of [ADMIN(), DEVELOPER(), MEMBER()])
    assert.equal(errorsOf(() => createInvitation(actor)).code, 'forbidden');
});

test('registration off blocks invited sign-ups too', () => {
  const inv = createInvitation(OWNER());
  setFlag('new_user_registration', false);
  assert.equal(registrationMode(), 'unavailable');
  assert.equal(errorsOf(() => registerAccount(form({ invite: inv.code }))).code, 'feature_unavailable');
});

test('Beta Invitations off pauses creating and accepting invitations', () => {
  const inv = createInvitation(OWNER());
  setFlag('beta_invitations', false);
  assert.equal(registrationAvailability().mode, 'unavailable');
  assert.equal(errorsOf(() => registerAccount(form({ invite: inv.code }))).code, 'feature_unavailable');
  assert.equal(errorsOf(() => createInvitation(OWNER())).code, 'feature_unavailable');
});

test('turning Closed Beta Mode off does not open public registration', () => {
  setFlag('closed_beta_mode', false);
  assert.equal(isEnabled('new_user_registration', { user: null }), false);
  assert.equal(registrationMode(), 'unavailable');
  assert.equal(errorsOf(() => registerAccount(form())).code, 'feature_unavailable');
  const last = S.flagHistory.at(-1);
  assert.equal(last.key, 'new_user_registration');
  assert.match(last.reason, /separate decision by the Owner/);
});

test('only the Owner can open public registration', () => {
  setFlag('closed_beta_mode', false);
  S.grants = { devlena: ['features.manage.production'] };
  assert.equal(errorsOf(() => setFlag('new_user_registration', true, DEVELOPER())).code, 'forbidden');
  setFlag('new_user_registration', true, OWNER());
  assert.equal(registrationMode(), 'public');
  assert.equal(registerAccount(form()).betaTester, undefined);
});

test('an emergency override of Closed Beta Mode fails closed, never public', () => {
  setEmergencyOverride(OWNER(), 'closed_beta_mode', true, 'Testing the override');
  assert.equal(registrationMode(), 'unavailable');
});

test('a partial rollout of Closed Beta Mode fails closed, never public', () => {
  changeFlag(OWNER(), { key: 'closed_beta_mode', env: 'production', patch: { rollout: 0 }, reason: 'Testing rollout' });
  assert.equal(registrationMode(), 'unavailable');
});

test('the Owner account is set up once, with the password the person chose', () => {
  cleanState();
  assert.equal(ownerSetupAvailable(), true);
  const owner = createOwnerAccount(form({ username: 'founder', journey: 'disciple' }));
  assert.equal(owner.role, 'owner');
  assert.equal(signIn('founder', PASSWORD).role, 'owner');
  assert.equal(ownerSetupAvailable(), false);
  assert.equal(errorsOf(() => createOwnerAccount(form())).code, 'forbidden');
});

test('a paused tester cannot sign in while the beta is closed; restoring access works', () => {
  const inv = createInvitation(OWNER());
  const f = form({ invite: inv.code });
  registerAccount(f);
  setTesterAccess(OWNER(), f.username, false);
  assert.equal(errorsOf(() => signIn(f.username, PASSWORD)).code, 'forbidden');
  setTesterAccess(OWNER(), f.username, true);
  assert.equal(signIn(f.username, PASSWORD).username, f.username);
});

test('returning users keep their journey', () => {
  const inv = createInvitation(OWNER());
  const f = form({ invite: inv.code, journey: 'disciple' });
  registerAccount(f);
  assert.equal(signIn(f.email, PASSWORD).journey, 'disciple');
});

test('wrong passwords are refused with one generic message', () => {
  const e = errorsOf(() => signIn('hannah', 'nope'));
  assert.equal(e.code, 'validation');
  assert.match(e.fields.form, /don’t match/);
});
