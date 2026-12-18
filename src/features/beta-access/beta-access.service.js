// @ts-check
/**
 * Closed beta access: invitations, tester access and the registration gate.
 *
 * Rules (also enforced by the database in production, see supabase/migrations):
 * - New User Registration off → nobody can register, invited or not.
 * - Closed Beta Mode on → registration needs a valid invitation (and Beta Invitations on).
 * - Closed Beta Mode off never opens registration by itself (see changeFlag), and anything
 *   ambiguous fails closed (see registrationMode).
 * - Invitations are random, single-use and expire after INVITATION_TTL_DAYS.
 * - "Beta tester" is a label on a member account, never a role: testers get Member permissions.
 *
 * Production: `beta_invitations` table; invitation tokens are stored hashed and checked by the
 * sign-up trigger. This preview keeps them in the local store.
 */
import { S, persist } from '../../lib/store.js';
import { requirePermission } from '../../lib/auth/permissions.js';
import { isEnabled, registrationMode } from '../../lib/feature-flags.js';
import { recordAudit } from '../../lib/audit.js';
import { isEmail } from '../../lib/validation.js';
import { FeatureUnavailableError, NotFoundError, ValidationError } from '../../lib/errors.js';

export const INVITATION_TTL_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

/** @returns {any[]} */
export const allInvitations = () => (S.invitations ||= []);

/** Letters and digits that can't be confused with each other. 32 symbols, so each random byte maps evenly. */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/**
 * 24 symbols (120 bits) from the cryptographic random generator. Codes are case-insensitive,
 * because links and people may change letter case.
 */
export function newInvitationCode() {
  const bytes = new Uint8Array(24);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
}

/** @param {any} inv @param {number} [now] @returns {'Pending'|'Accepted'|'Revoked'|'Expired'} */
export function invitationState(inv, now = Date.now()) {
  if (inv.acceptedAt) return 'Accepted';
  if (inv.revokedAt) return 'Revoked';
  if (now >= inv.expiresAt) return 'Expired';
  return 'Pending';
}

/** Is there an Owner account yet? */
export const hasOwner = () => Object.values(S.accounts || {}).some((a) => a.role === 'owner');

/**
 * What the registration page should offer right now.
 * @returns {{mode:'invite'|'public'|'unavailable', message:string}}
 */
export function registrationAvailability() {
  const mode = registrationMode();
  if (mode === 'unavailable')
    return { mode, message: 'Registration is closed right now. If you were invited, please check back soon.' };
  if (mode === 'invite' && !isEnabled('beta_invitations', { user: null }))
    return { mode: 'unavailable', message: 'The Garden is in a closed beta, and invitations are paused right now.' };
  if (mode === 'invite')
    return { mode, message: 'The Garden is in a closed beta. You need an invitation to create an account.' };
  return { mode, message: '' };
}

/**
 * Check an invitation code for registration. Throws a field error under `invite`.
 * @param {string} code
 */
export function validInvitation(code) {
  const c = String(code || '')
    .trim()
    .toUpperCase();
  if (!c) throw new ValidationError({ invite: 'Enter the invitation code from your invitation.' });
  const inv = allInvitations().find((i) => String(i.code).toUpperCase() === c);
  const state = inv && invitationState(inv);
  if (!inv || state === 'Revoked') throw new ValidationError({ invite: 'That invitation code isn’t valid.' });
  if (state === 'Accepted') throw new ValidationError({ invite: 'That invitation has already been used.' });
  if (state === 'Expired') throw new ValidationError({ invite: 'That invitation has expired. Ask for a new one.' });
  return inv;
}

/** Mark an invitation used by a new account. Called only by registration. @param {any} inv @param {string} username */
export function acceptInvitation(inv, username) {
  inv.acceptedAt = Date.now();
  inv.acceptedBy = username;
  recordAudit({ username, role: 'member' }, 'beta.invitation_accepted', inv.id, { details: 'Account created' });
}

/**
 * Invite a tester. Owner only (`beta.manage`), and only while Beta Invitations is on.
 * @param {any} actor @param {{email?:string, note?:string}} input
 */
export function createInvitation(actor, input = {}) {
  requirePermission(actor, 'beta.manage');
  if (!isEnabled('beta_invitations', { user: actor }))
    throw new FeatureUnavailableError('beta_invitations', 'Beta invitations are switched off.');
  const email = String(input.email || '').trim();
  const note = String(input.note || '').trim();
  if (email && !isEmail(email)) throw new ValidationError({ email: 'Enter a valid email address, or leave it blank.' });
  if (note.length > 120) throw new ValidationError({ note: 'Keep the note under 120 characters.' });
  const now = Date.now();
  const inv = {
    id: 'INV-' + String(allInvitations().length + 1).padStart(4, '0'),
    code: newInvitationCode(),
    email,
    note,
    createdBy: actor.username,
    createdAt: now,
    expiresAt: now + INVITATION_TTL_DAYS * DAY_MS,
    acceptedAt: null,
    acceptedBy: null,
    revokedAt: null,
  };
  allInvitations().push(inv);
  recordAudit(actor, 'beta.invitation_created', inv.id, { details: email ? `For ${email}` : 'No email recorded' });
  persist();
  return inv;
}

/** Revoke an invitation that has not been used. @param {any} actor @param {string} id */
export function revokeInvitation(actor, id) {
  requirePermission(actor, 'beta.manage');
  const inv = allInvitations().find((i) => i.id === id);
  if (!inv) throw new NotFoundError('That invitation was not found.');
  if (invitationState(inv) !== 'Pending')
    throw new ValidationError({ invite: 'Only pending invitations can be revoked.' });
  inv.revokedAt = Date.now();
  recordAudit(actor, 'beta.invitation_revoked', inv.id);
  persist();
}

/** Accounts that joined through an invitation. */
export const betaTesters = () => Object.values(S.accounts || {}).filter((a) => a.betaTester);

/**
 * Pause or restore a tester's access. A paused tester cannot sign in while Closed Beta Mode is on.
 * Never changes roles or permissions. @param {any} actor @param {string} username @param {boolean} allowed
 */
export function setTesterAccess(actor, username, allowed) {
  requirePermission(actor, 'beta.manage');
  const acct = S.accounts?.[username];
  if (!acct || !acct.betaTester) throw new NotFoundError('That beta tester was not found.');
  acct.betaAccess = allowed ? 'Active' : 'Paused';
  recordAudit(actor, allowed ? 'beta.access_restored' : 'beta.access_paused', username);
  persist();
}

/** May this account sign in under the beta rules? Staff and non-testers are unaffected. @param {any} acct */
export const betaAllowsSignIn = (acct) =>
  !(acct?.betaTester && acct.betaAccess === 'Paused' && isEnabled('closed_beta_mode', { user: null }));
