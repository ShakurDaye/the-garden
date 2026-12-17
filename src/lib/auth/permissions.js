// @ts-check
/**
 * Centralized authorization. Every protected view and service calls `can` / `requirePermission`.
 * Production: the same checks run on the server (route handlers / server actions) and in
 * Postgres row-level security; browser checks only decide what to show.
 */
import { ROLES } from '../../config/permissions.js';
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
