// @ts-check
/**
 * Decides whether the current visitor may open a view. Called by the router for every render,
 * so direct URLs (#report-issue) get the same checks as menu clicks.
 */
import { ROUTES } from '../config/routes.js';
import { can, isOwner } from './auth/permissions.js';
import { evaluateFlag } from './feature-flags.js';

/**
 * @param {string} view
 * @param {{user:any, guest:boolean}} who
 * @returns {{ok:true, ownerOverride?:boolean} | {ok:false, kind:'signin'|'landing'|'forbidden'|'feature', message:string, flag?:string}}
 */
export function checkRoute(view, { user, guest }) {
  const r = ROUTES[view];
  if (!r) return { ok: false, kind: 'feature', message: 'That page does not exist.' };
  if (r.access === 'public') return { ok: true };
  if (!user && !guest) return { ok: false, kind: 'landing', message: 'Please choose your journey or log in.' };
  if (r.access === 'account' && !user)
    return { ok: false, kind: 'signin', message: 'Create an account or log in to use this page.' };
  if (r.permission && !can(user, r.permission))
    return { ok: false, kind: 'forbidden', message: 'You do not have access to this page.' };
  if (r.flag) {
    const ev = evaluateFlag(r.flag, { user });
    if (!ev.enabled) {
      if (r.ownerKeepsAccess && isOwner(user)) return { ok: true, ownerOverride: true };
      return { ok: false, kind: 'feature', message: 'This feature is not available right now.', flag: r.flag };
    }
  }
  return { ok: true };
}
