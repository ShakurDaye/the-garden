import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { checkRoute } from '../../src/lib/route-guard.js';
import { ROUTES } from '../../src/config/routes.js';
import { can } from '../../src/lib/auth/permissions.js';
import { ROLES } from '../../src/config/permissions.js';
import { resetState, OWNER, ADMIN, DEVELOPER, MEMBER } from '../fixtures/state.js';

beforeEach(() => resetState());

const PUBLIC = ['landing', 'login', 'register', 'owner-setup', 'reset-password', 'guidelines'];

test('only the sign-in, registration and guidelines pages are public', () => {
  assert.deepEqual(
    Object.keys(ROUTES)
      .filter((v) => ROUTES[v].access === 'public')
      .sort(),
    [...PUBLIC].sort(),
  );
  for (const v of Object.keys(ROUTES)) assert.ok(['public', 'account'].includes(ROUTES[v].access), v);
});

test('every other page sends signed-out visitors to Log in, whatever else they claim', () => {
  for (const v of Object.keys(ROUTES).filter((x) => !PUBLIC.includes(x))) {
    const r = checkRoute(v, /** @type {any} */ ({ user: null, guest: true }));
    assert.equal(r.ok, false, v);
    assert.equal(r.kind, 'signin', v);
  }
});

test('Brand Assets is for the Owner only', () => {
  assert.equal(checkRoute('brand', { user: OWNER() }).ok, true);
  for (const u of [ADMIN(), DEVELOPER(), MEMBER()]) assert.equal(checkRoute('brand', { user: u }).kind, 'forbidden');
  const holders = Object.keys(ROLES).filter((role) => can({ username: 'x', role }, 'brand.manage'));
  assert.deepEqual(holders, ['owner']);
});

test('members reach member pages but not staff pages', () => {
  for (const v of ['home', 'feed', 'circles', 'prayer', 'settings'])
    assert.equal(checkRoute(v, { user: MEMBER() }).ok, true, v);
  for (const v of ['owner', 'feature-management', 'admin-issues', 'audit-logs'])
    assert.equal(checkRoute(v, { user: MEMBER() }).ok, false, v);
});
