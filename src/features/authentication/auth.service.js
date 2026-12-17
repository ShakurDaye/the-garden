// @ts-check
/**
 * Accounts: registration, the one-time Owner setup, sign-in and deleting your own account.
 *
 * Every new account gets the Member role. Staff roles are never chosen at registration; they are
 * assigned by the Owner (database) and the Owner account is created once, by the person who
 * controls the deployment, with a password they choose. No credentials are written in the code.
 *
 * Preview: accounts live in this browser and passwords use a non-cryptographic hash.
 * Production: Supabase Auth (verified email, secure password storage) plus the `profiles` table,
 * with the sign-up trigger enforcing the registration rules (see supabase/migrations).
 */
import { S, persist } from '../../lib/store.js';
import { hashPw } from '../../lib/auth/password.js';
import { isEmail, pwOk } from '../../lib/validation.js';
import { recordAudit } from '../../lib/audit.js';
import { AuthorizationError, FeatureUnavailableError, ValidationError } from '../../lib/errors.js';
import {
  acceptInvitation,
  betaAllowsSignIn,
  hasOwner,
  registrationAvailability,
  validInvitation,
} from '../beta-access/beta-access.service.js';

export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;

/** @param {any} acct */
const publicUser = (acct) => {
  const { pw: _pw, ...user } = acct;
  return user;
};

/**
 * Field rules shared by registration and Owner setup.
 * @param {{first:string,last:string,username:string,email:string,password:string,password2:string,journey?:string,tos?:boolean,guidelines?:boolean}} f
 * @param {{needsAgreements:boolean}} opts
 */
export function accountErrors(f, { needsAgreements }) {
  const accounts = Object.values(S.accounts || {});
  const taken = accounts.some((a) => a.username.toLowerCase() === f.username.toLowerCase());
  const emailTaken = accounts.some((a) => a.email.toLowerCase() === f.email.toLowerCase());
  /** @type {Record<string,string>} */
  const e = {
    first: f.first ? '' : 'First name is required.',
    last: f.last ? '' : 'Last name is required.',
    username: !f.username
      ? 'Choose a username.'
      : !USERNAME_PATTERN.test(f.username)
        ? 'Use 3–20 letters, numbers or underscores.'
        : taken
          ? 'That username is already taken.'
          : '',
    email: !f.email
      ? 'Email address is required.'
      : !isEmail(f.email)
        ? 'Enter a valid email address.'
        : emailTaken
          ? 'An account with this email already exists.'
          : '',
    password: pwOk(f.password) ? '' : 'Password does not meet the requirements below.',
    password2: !f.password2 ? 'Confirm your password.' : f.password !== f.password2 ? 'Passwords do not match.' : '',
    journey: f.journey === 'new' || f.journey === 'disciple' ? '' : 'Choose where you are in your walk with Christ.',
  };
  if (needsAgreements) {
    e.tos = f.tos ? '' : 'Please agree to the Terms of Service.';
    e.guidelines = f.guidelines ? '' : 'Please agree to the Community Guidelines.';
  }
  return Object.fromEntries(Object.entries(e).filter(([, m]) => m));
}

/**
 * Create a Member account, following the registration and closed-beta rules.
 * @param {any} f form fields, plus `invite` (code) when registration is invitation-only
 */
export function registerAccount(f) {
  const avail = registrationAvailability();
  if (avail.mode === 'unavailable') throw new FeatureUnavailableError('new_user_registration', avail.message);
  /** @type {Record<string,string>} */
  const errors = accountErrors(f, { needsAgreements: true });
  let invitation = null;
  if (avail.mode === 'invite') {
    try {
      invitation = validInvitation(f.invite);
    } catch (e) {
      Object.assign(errors, /** @type {any} */ (e).fields);
    }
  }
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const now = Date.now();
  const acct = {
    role: 'member',
    first: f.first,
    last: f.last,
    username: f.username,
    email: f.email,
    pw: hashPw(f.password),
    journey: f.journey,
    bio: '',
    verse: '',
    joined: now,
    lastSignIn: now,
    ...(invitation ? { betaTester: true, betaAccess: 'Active', invitation: invitation.id } : {}),
  };
  S.accounts[acct.username] = acct;
  if (invitation) acceptInvitation(invitation, acct.username);
  recordAudit(acct, 'account.registered', acct.username, {
    details: invitation ? `Invitation ${invitation.id}` : 'Public registration',
  });
  persist();
  return publicUser(acct);
}

/** Can the one-time Owner setup run? Only while no Owner exists. */
export const ownerSetupAvailable = () => !hasOwner();

/**
 * One-time Owner account setup. Refused once an Owner exists, so it cannot be used to take over.
 * Preview only: in production the Owner is assigned in the database (docs/beta-launch.md).
 * @param {any} f
 */
export function createOwnerAccount(f) {
  if (hasOwner()) throw new AuthorizationError('The Owner account has already been set up.');
  const errors = accountErrors({ ...f }, { needsAgreements: false });
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const now = Date.now();
  const acct = {
    role: 'owner',
    first: f.first,
    last: f.last,
    username: f.username,
    email: f.email,
    pw: hashPw(f.password),
    journey: f.journey,
    bio: '',
    verse: '',
    joined: now,
    lastSignIn: now,
  };
  S.accounts[acct.username] = acct;
  recordAudit(acct, 'owner.account_created', acct.username, { details: 'One-time Owner setup' });
  persist();
  return publicUser(acct);
}

/**
 * Check a username or email and password. Returns the signed-in user, or throws.
 * @param {string} id @param {string} password
 */
export function signIn(id, password) {
  const key = String(id).trim().toLowerCase();
  const acct = Object.values(S.accounts || {}).find(
    (a) => a.username.toLowerCase() === key || a.email.toLowerCase() === key,
  );
  if (!acct || acct.pw !== hashPw(password))
    throw new ValidationError({ form: 'That username or email and password don’t match. Please try again.' });
  if (!betaAllowsSignIn(acct))
    throw new AuthorizationError('Your beta access is paused. Please contact The Garden team.');
  acct.lastSignIn = Date.now();
  persist();
  return publicUser(acct);
}

/**
 * Delete your own account and the content only you own. Reported issues and audit history are
 * kept (they belong to the platform record). The Owner account cannot be deleted this way.
 * @param {any} actor
 */
export function deleteOwnAccount(actor) {
  const u = actor?.username;
  const acct = u && S.accounts?.[u];
  if (!acct) throw new AuthorizationError('Please log in to continue.');
  if (acct.role === 'owner') throw new AuthorizationError('The Owner account can’t be deleted from Settings.');
  // Counts stay true: their Amens and shares stop counting on other people's Seeds.
  for (const id of S.userData?.[u]?.amened || []) {
    const seed = (S.seeds || []).find((s) => s.id === id);
    if (seed) seed.amens = Math.max(0, seed.amens - 1);
  }
  delete S.accounts[u];
  if (S.userData) delete S.userData[u];
  const removed = new Set((S.seeds || []).filter((s) => s.a === u && !s.share).map((s) => s.id));
  for (const share of (S.seeds || []).filter((s) => s.a === u && s.share)) {
    const original = (S.seeds || []).find((s) => s.id === share.share.of);
    if (original) original.sharesN = Math.max(0, original.sharesN - 1);
  }
  // Their Seeds and shares go, along with other people's shares of their Seeds.
  S.seeds = (S.seeds || []).filter((s) => s.a !== u && !(s.share && removed.has(s.share.of)));
  for (const s of S.seeds) s.replies = (s.replies || []).filter((/** @type {any} */ r) => r.a !== u);
  S.notifs = (S.notifs || []).filter((n) => n.to !== u);
  recordAudit(actor, 'account.deleted', u, { details: 'Deleted by the account holder' });
  persist();
}
