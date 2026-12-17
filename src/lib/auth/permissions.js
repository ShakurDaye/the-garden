// @ts-check
/**
 * Centralized authorization. Every protected view and service calls `can` / `requirePermission`.
 * Production: the same checks run on the server (route handlers / server actions) and in
 * Postgres row-level security; browser checks only decide what to show.
 */
import { GRANTABLE, ROLES } from '../../config/permissions.js';
import { S } from '../store.js';
import { AuthenticationError, AuthorizationError } from '../errors.js';

/** @typedef {import('../../config/permissions.js').Role} Role */

/** @param {{role?:string}|null|undefined} user @returns {Role} */
export function roleOf(user) {
  const role = user?.role;
  return role === 'owner' || role === 'developer' || role === 'administrator' || role === 'moderator' ? role : 'member';
}

/** @param {{username?:string, role?:string}|null|undefined} user */
export function permissionsOf(user) {
  if (!user) return new Set();
  const granted = (S.grants && user.username && S.grants[user.username]) || [];
  // Individual grants only ever apply to staff; members cannot be granted staff powers.
  const extra = roleOf(user) === 'member' ? [] : granted;
  return new Set([...ROLES[roleOf(user)].permissions, ...extra]);
}

/** @param {{username?:string, role?:string}|null|undefined} user @param {string} permission */
export const can = (user, permission) => permissionsOf(user).has(permission);

/**
 * Throws unless `user` holds `permission`.
 * @param {{username?:string, role?:string}|null|undefined} user
 * @param {string} permission
 */
export function requirePermission(user, permission) {
  if (!user) throw new AuthenticationError();
  if (!can(user, permission)) throw new AuthorizationError();
}

/** @param {{role?:string}|null|undefined} user */
export const isOwner = (user) => roleOf(user) === 'owner';

/**
 * Grant or remove an individual permission (e.g. Production flag changes for one developer).
 * Owner only, never to themselves, and only permissions on the recipient role's grantable list.
 * Mirrors the database rule (validate_staff_grant). Audited by the caller's audit helper.
 * @param {any} actor @param {{username:string, role?:string}} target @param {string} permission @param {boolean} on
 */
export function setStaffGrant(actor, target, permission, on) {
  if (!isOwner(actor)) throw new AuthorizationError('Only the Owner can authorize staff.');
  if (!target || target.username === actor.username)
    throw new AuthorizationError('You cannot change your own permissions.');
  const role = roleOf(target);
  const allowed = /** @type {Record<string, readonly string[]>} */ (GRANTABLE)[role] || [];
  if (!allowed.includes(permission))
    throw new AuthorizationError(`That permission cannot be granted to a ${role} account.`);
  S.grants ||= {};
  const list = new Set(S.grants[target.username] || []);
  if (on) list.add(permission);
  else list.delete(permission);
  S.grants[target.username] = [...list];
}
