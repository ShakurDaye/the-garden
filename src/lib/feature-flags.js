// @ts-check
/**
 * The single feature flag evaluation and management service.
 * All flag checks in the app go through `evaluateFlag` / `isEnabled` with a flag key.
 *
 * Evaluation order: definition → implemented → emergency override → environment config
 * → user targeting → rollout percentage → dependencies.
 * Flags never grant permissions; callers check authorization separately.
 */
import { getFlagDefinition } from '../config/feature-flags.js';
import { ENVIRONMENT_LABELS } from '../config/environment.js';
import { S, persist } from './store.js';
import { requirePermission, roleOf, isOwner, can } from './auth/permissions.js';
import { recordAudit } from './audit.js';
import { ValidationError, NotFoundError, AuthorizationError } from './errors.js';

const MAX_DEPENDENCY_DEPTH = 5;
const ISSUE_ID_PATTERN = /^GRD-\d{4,}$/;

/** Deterministic 0–99 bucket so a user stays in or out of a rollout consistently. */
export function rolloutBucket(/** @type {string} */ key, /** @type {string} */ subject) {
  let h = 2166136261;
  for (const ch of `${key}:${subject}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h % 100;
}

/** @param {string} key @param {string} [env] */
export const flagConfig = (key, env = S.env) => S.flagState?.[env]?.[key];

/**
 * @param {string} key
 * @param {{user?: any, env?: string}} [ctx]
 * @returns {{enabled:boolean, reason:string}}
 */
export function evaluateFlag(key, ctx = {}, depth = 0) {
  const user = ctx.user === undefined ? S.user : ctx.user;
  const env = ctx.env || S.env;
  const def = getFlagDefinition(key);
  if (!def) return { enabled: false, reason: 'Unknown feature' };
  if (!def.implemented) return { enabled: false, reason: 'Not implemented yet' };
  if (S.flagOverrides?.[key] === 'off') return { enabled: false, reason: 'Emergency override is on' };
  const cfg = flagConfig(key, env);
  if (!cfg) return { enabled: false, reason: `No configuration for ${env}` };
  if (!cfg.enabled) return { enabled: false, reason: `Turned off in ${ENVIRONMENT_LABELS[env] || env}` };
  const t = cfg.targeting || { mode: 'all', roles: [], users: [] };
  if (t.mode === 'roles' && !t.roles.includes(roleOf(user)))
    return { enabled: false, reason: 'Not targeted to this role' };
  if (t.mode === 'users' && !(user && t.users.includes(user.username)))
    return { enabled: false, reason: 'Not targeted to this user' };
  if (cfg.rollout < 100 && rolloutBucket(key, user?.username || 'guest') >= cfg.rollout)
    return { enabled: false, reason: `Outside the ${cfg.rollout}% rollout` };
  if (depth < MAX_DEPENDENCY_DEPTH) {
    for (const dep of def.dependsOn) {
      if (!evaluateFlag(dep, { user, env }, depth + 1).enabled)
        return { enabled: false, reason: `Requires ${getFlagDefinition(dep)?.name || dep}` };
    }
  }
  return { enabled: true, reason: 'On' };
}

/** @param {string} key @param {{user?: any, env?: string}} [ctx] */
export const isEnabled = (key, ctx) => evaluateFlag(key, ctx).enabled;

const clone = (/** @type {any} */ o) => JSON.parse(JSON.stringify(o));

/**
 * Change a flag's configuration in one environment.
 * @param {any} actor
 * @param {{key:string, env:string, patch:Partial<import('../config/feature-flags.js').FlagConfig>, reason:string, issueId?:string|null}} change
 */
export function changeFlag(actor, { key, env, patch, reason, issueId = null }) {
  requirePermission(actor, 'features.manage');
  if (env === 'production') requirePermission(actor, 'features.manage.production');
  if (!getFlagDefinition(key)) throw new NotFoundError('Unknown feature flag.');
  /** @type {Record<string,string>} */
  const errors = {};
  if (!reason || reason.trim().length < 5) errors.reason = 'Give a reason of at least 5 characters.';
  if (issueId && !ISSUE_ID_PATTERN.test(issueId)) errors.issueId = 'Use an issue ID like GRD-0001.';
  if (issueId && !(S.issues || []).some((i) => i.id === issueId)) errors.issueId = 'No issue with that ID.';
  if (patch.enabled && !getFlagDefinition(key)?.implemented)
    errors.enabled = 'This feature is not implemented yet, so it cannot be turned on.';
  if (patch.rollout !== undefined && !(Number.isInteger(patch.rollout) && patch.rollout >= 0 && patch.rollout <= 100))
    errors.rollout = 'Rollout must be a whole number from 0 to 100.';
  if (Object.keys(errors).length) throw new ValidationError(errors);

  const cfg = flagConfig(key, env);
  if (!cfg) throw new NotFoundError(`No configuration for ${env}.`);
  // Opening public registration (registration on while Closed Beta Mode is off) is the Owner's call alone.
  const closedBetaOn = flagConfig('closed_beta_mode', env)?.enabled;
  const opensRegistration = key === 'new_user_registration' && patch.enabled && !cfg.enabled && !closedBetaOn;
  if (opensRegistration && !isOwner(actor))
    throw new AuthorizationError('Only the Owner can open public registration.');
  const before = clone(cfg);
  Object.assign(cfg, clone(patch), {
    updatedAt: Date.now(),
    updatedBy: actor.username,
    reason: reason.trim(),
    issueId: issueId || null,
  });
  const entry = {
    id: 'FH-' + String((S.flagHistory || []).length + 1).padStart(4, '0'),
    at: cfg.updatedAt,
    key,
    env,
    by: actor.username,
    reason: cfg.reason,
    issueId: cfg.issueId,
    before,
    after: clone(cfg),
  };
  (S.flagHistory ||= []).push(entry);
  recordAudit(actor, 'feature_flag.updated', key, { details: describeChange(before, cfg), issueId: cfg.issueId, env });
  // Leaving closed beta never opens public registration by itself: registration is switched off
  // too, and turning it back on is a separate, Owner-only change (see above).
  if (key === 'closed_beta_mode' && before.enabled && !cfg.enabled) {
    const reg = flagConfig('new_user_registration', env);
    if (reg?.enabled) {
      const regBefore = clone(reg);
      Object.assign(reg, {
        enabled: false,
        updatedAt: cfg.updatedAt,
        updatedBy: actor.username,
        reason: AUTO_REGISTRATION_OFF,
      });
      S.flagHistory.push({
        id: 'FH-' + String(S.flagHistory.length + 1).padStart(4, '0'),
        at: cfg.updatedAt,
        key: 'new_user_registration',
        env,
        by: actor.username,
        reason: AUTO_REGISTRATION_OFF,
        issueId: null,
        before: regBefore,
        after: clone(reg),
      });
      recordAudit(actor, 'feature_flag.updated', 'new_user_registration', {
        details: `${describeChange(regBefore, reg)} (automatic: Closed Beta Mode turned off)`,
        env,
      });
    }
  }
  persist();
  return entry;
}

const AUTO_REGISTRATION_OFF =
  'Closed Beta Mode was turned off. Public registration needs a separate decision by the Owner.';

/**
 * Is registration in closed-beta (invitation-only) mode? Fails closed: if Closed Beta Mode is on in
 * the environment's configuration but does not evaluate as on (an emergency override, rollout or
 * targeting), registration is treated as unavailable rather than public.
 * @param {string} [env]
 * @returns {'invite'|'public'|'unavailable'}
 */
export function registrationMode(env = S.env) {
  const ctx = { user: null, env };
  if (!evaluateFlag('new_user_registration', ctx).enabled) return 'unavailable';
  const configuredOn = !!flagConfig('closed_beta_mode', env)?.enabled;
  const overridden = S.flagOverrides?.closed_beta_mode === 'off';
  const evaluatedOn = evaluateFlag('closed_beta_mode', ctx).enabled;
  if (configuredOn && evaluatedOn) return 'invite';
  if (configuredOn || overridden) return 'unavailable';
  return 'public';
}

/**
 * Restore the configuration a flag had before a given change. Recorded as a new change.
 * @param {any} actor @param {string} historyId @param {string} reason
 */
export function rollbackFlag(actor, historyId, reason) {
  const h = (S.flagHistory || []).find((x) => x.id === historyId);
  if (!h) throw new NotFoundError('That change was not found.');
  const { enabled, rollout, targeting } = h.before;
  return changeFlag(actor, {
    key: h.key,
    env: h.env,
    patch: { enabled, rollout, targeting },
    reason: `Rollback of ${h.id}: ${reason}`,
    issueId: h.issueId,
  });
}

/** Emergency kill switch, all environments. Owner only. */
export function setEmergencyOverride(
  /** @type {any} */ actor,
  /** @type {string} */ key,
  /** @type {boolean} */ on,
  /** @type {string} */ reason,
) {
  if (!isOwner(actor)) throw new AuthorizationError('Only the Owner can use emergency overrides.');
  if (!reason || reason.trim().length < 5)
    throw new ValidationError({ reason: 'Give a reason of at least 5 characters.' });
  S.flagOverrides ||= {};
  if (on) S.flagOverrides[key] = 'off';
  else delete S.flagOverrides[key];
  recordAudit(actor, on ? 'feature_flag.emergency_off' : 'feature_flag.emergency_cleared', key, {
    details: reason.trim(),
    env: 'all',
  });
  persist();
}

/** @param {any} a @param {any} b */
export function describeChange(a, b) {
  const parts = [];
  if (a.enabled !== b.enabled) parts.push(`${a.enabled ? 'On' : 'Off'} → ${b.enabled ? 'On' : 'Off'}`);
  if (a.rollout !== b.rollout) parts.push(`rollout ${a.rollout}% → ${b.rollout}%`);
  if (JSON.stringify(a.targeting) !== JSON.stringify(b.targeting))
    parts.push(`targeting ${targetLabel(a.targeting)} → ${targetLabel(b.targeting)}`);
  return parts.join(', ') || 'No change';
}

/** @param {{mode:string, roles:string[], users:string[]}} t */
export const targetLabel = (t) =>
  t.mode === 'roles'
    ? `roles: ${t.roles.join(', ') || 'none'}`
    : t.mode === 'users'
      ? `users: ${t.users.join(', ') || 'none'}`
      : 'everyone';

/** May this actor change flags in `env`? (Views use this to enable controls; changeFlag enforces it.) */
export const canManageFlags = (/** @type {any} */ actor, /** @type {string} */ env) =>
  can(actor, 'features.manage') && (env !== 'production' || can(actor, 'features.manage.production'));
