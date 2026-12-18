import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { setSupabaseClientForTests } from '../../src/lib/supabase-client.js';
import {
  remoteRegistrationAvailability,
  remoteRegister,
  remoteSignIn,
  remoteCurrentUser,
  remoteSendPasswordReset,
  remoteUpdatePassword,
} from '../../src/features/authentication/supabase-auth.service.js';
import { remoteCreateInvitation, remoteOwnerMetrics } from '../../src/features/beta-access/supabase-beta.service.js';
import { fakeSupabase } from '../mocks/fake-supabase.js';

afterEach(() => setSupabaseClientForTests(null));
const use = (setup) => {
  const sb = fakeSupabase(setup);
  setSupabaseClientForTests(sb);
  return sb;
};
const form = (extra = {}) => ({
  first: 'Faith',
  last: 'Tester',
  username: 'faith_t',
  email: 'faith@example.com',
  password: 'Seedling2026',
  password2: 'Seedling2026',
  journey: 'new',
  tos: true,
  guidelines: true,
  invite: 'ABC123',
  ...extra,
});
const fail = async (p) => {
  try {
    await p;
  } catch (e) {
    return e;
  }
  assert.fail('expected an error');
};

test('registration availability comes from the database and fails closed', async () => {
  use({ rpc: { registration_mode: 'invite' } });
  assert.equal((await remoteRegistrationAvailability()).mode, 'invite');
  use({ rpc: { registration_mode: 'invite', is_flag_enabled: false } });
  assert.equal((await remoteRegistrationAvailability()).mode, 'unavailable');
  use({ rpc: { registration_mode: 'unavailable' } });
  assert.equal((await remoteRegistrationAvailability()).mode, 'unavailable');
  use({ rpcError: { registration_mode: { message: 'offline' } } });
  assert.equal((await fail(remoteRegistrationAvailability())).code, 'service_unavailable');
});

test('sign-up sends only profile details and the invitation, never a role', async () => {
  const sb = use({});
  const r = await remoteRegister(form());
  assert.equal(r.needsConfirmation, true);
  const [, args] = sb.calls.find((c) => c[0] === 'signUp');
  assert.equal(args.email, 'faith@example.com');
  assert.deepEqual(args.options.data, {
    username: 'faith_t',
    first_name: 'Faith',
    last_name: 'Tester',
    journey: 'new_believer',
    invitation: 'ABC123',
  });
  assert.ok(!('role' in args.options.data));
  assert.equal(args.options.emailRedirectTo, 'https://shakurdaye.github.io/the-garden/');
});

test('sign-up checks the username and invitation first, and stops on closed registration', async () => {
  use({ rpc: { username_available: false, invitation_is_valid: false } });
  const e = await fail(remoteRegister(form()));
  assert.equal(e.code, 'validation');
  assert.match(e.fields.username, /taken/);
  assert.match(e.fields.invite, /isn’t valid/);
  use({ rpc: { registration_mode: 'unavailable' } });
  assert.equal((await fail(remoteRegister(form()))).code, 'feature_unavailable');
  const sb = use({});
  const bad = await fail(remoteRegister(form({ password2: 'nope', journey: 'admin', tos: false })));
  assert.deepEqual(Object.keys(bad.fields).sort(), ['journey', 'password2', 'tos']);
  assert.equal(sb.calls.filter((c) => c[0] === 'signUp').length, 0);
});

test('a refused sign-up gets one generic message', async () => {
  use({ signUp: { data: null, error: { status: 500, message: 'Database error saving new user' } } });
  const e = await fail(remoteRegister(form()));
  assert.match(e.fields.form, /couldn’t create your account/);
  assert.ok(!/Database/.test(e.fields.form), 'no internal details');
});

test('sign-in: generic message for wrong details, email only, unconfirmed accounts told to confirm', async () => {
  use({ signIn: { error: { status: 400, message: 'Invalid login credentials' } } });
  assert.match((await fail(remoteSignIn('faith@example.com', 'x', true))).fields.form, /don’t match/);
  use({ signIn: { error: { status: 400, message: 'Email not confirmed' } } });
  assert.match((await fail(remoteSignIn('faith@example.com', 'x', true))).fields.form, /confirm your email/);
  use({ signIn: { error: { status: 429, message: 'rate limit' } } });
  assert.match((await fail(remoteSignIn('faith@example.com', 'x', true))).fields.form, /Too many attempts/);
  use({});
  assert.match((await fail(remoteSignIn('faith_t', 'x', true))).fields.form, /email address/);
});

test('the signed-in account and its role come from the database', async () => {
  use({
    tables: {
      profiles: [
        {
          username: 'faith_t',
          first_name: 'Faith',
          last_name: 'Tester',
          journey: 'disciple',
          beta_tester: true,
          created_at: '2026-12-17T00:00:00Z',
        },
      ],
      user_roles: [{ role: 'member' }],
    },
  });
  const u = await remoteSignIn('faith@example.com', 'Seedling2026', true);
  assert.deepEqual(
    { username: u.username, journey: u.journey, role: u.role, betaTester: u.betaTester },
    { username: 'faith_t', journey: 'disciple', role: 'member', betaTester: true },
  );
});

test('an account without a profile cannot sign in', async () => {
  const sb = use({ tables: { profiles: [], user_roles: [] } });
  const e = await fail(remoteSignIn('faith@example.com', 'Seedling2026', true));
  assert.match(e.fields.form, /don’t match/);
  assert.ok(sb.calls.some((c) => c[0] === 'signOut'));
  assert.equal(await remoteCurrentUser(), null);
});

test('password reset never reveals whether an email is registered; new passwords are checked', async () => {
  const sb = use({});
  await remoteSendPasswordReset('someone@example.com');
  assert.equal(sb.calls.find((c) => c[0] === 'reset')[2].redirectTo, 'https://shakurdaye.github.io/the-garden/');
  assert.equal((await fail(remoteUpdatePassword('short'))).code, 'validation');
  await remoteUpdatePassword('Seedling2027');
  assert.ok(sb.calls.some((c) => c[0] === 'updateUser'));
});

test('Owner tools turn database refusals into a permission error', async () => {
  use({ rpcError: { owner_metrics: { code: '42501', message: 'Not allowed' } } });
  assert.equal((await fail(remoteOwnerMetrics())).code, 'forbidden');
  use({ rpc: { create_beta_invitation: 'CODE123' } });
  assert.equal(await remoteCreateInvitation({ email: 'friend@example.com' }), 'CODE123');
  assert.equal((await fail(remoteCreateInvitation({ email: 'not-an-email' }))).code, 'validation');
});
