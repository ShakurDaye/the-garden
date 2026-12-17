// @ts-check
/**
 * Administrative audit log. Append-only: entries are never edited or removed by the app.
 * Production: the `admin_audit_logs` table, written by server code only.
 */
import { S, persist } from './store.js';
import { roleOf } from './auth/permissions.js';

/**
 * @param {{username:string, role?:string}|null} actor
 * @param {string} action           dotted verb, e.g. feature_flag.updated
 * @param {string} target           what was acted on, e.g. website_issue_reporting
 * @param {{details?:string, issueId?:string|null, env?:string}} [extra]
 */
export function recordAudit(actor, action, target, extra = {}) {
  if (!Array.isArray(S.audit)) S.audit = [];
  const entry = {
    id: 'AUD-' + String(S.audit.length + 1).padStart(5, '0'),
    at: Date.now(),
    actor: actor?.username ?? 'system',
    role: actor ? roleOf(actor) : 'system',
    action,
    target,
    details: extra.details ?? '',
    issueId: extra.issueId ?? null,
    env: extra.env ?? S.env,
  };
  S.audit.push(entry);
  persist();
  return entry;
}
