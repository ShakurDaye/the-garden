// @ts-check
/**
 * Staff issue management: triage, assignment, notes, QA verification and closure.
 * Access: `issues.read.all` plus the `issue_management` flag. The Owner keeps essential
 * access when the flag is off. Each change checks its own permission and is audited.
 */
import { S } from '../../lib/store.js';
import { userData } from '../../lib/user-data.js';
import { requirePermission, can, isOwner, roleOf } from '../../lib/auth/permissions.js';
import { isEnabled } from '../../lib/feature-flags.js';
import { getFlagDefinition } from '../../config/feature-flags.js';
import { recordAudit } from '../../lib/audit.js';
import { FeatureUnavailableError, NotFoundError, ValidationError } from '../../lib/errors.js';
import { notify } from '../notifications/notifications.service.js';
import {
  CLOSED_STATUSES,
  NON_DEFECT_CLOSURES,
  PRIORITIES,
  SEVERITIES,
  STATUSES,
  VERIFIED_CLOSURE_STATUSES,
} from '../issue-reporting/issue.schema.js';
import { allIssues, findIssue, saveIssues } from '../issue-reporting/issue.repository.js';

/** Throws unless the actor may use Issue Management right now. */
export function requireIssueManagement(/** @type {any} */ actor) {
  requirePermission(actor, 'issues.read.all');
  if (!isEnabled('issue_management', { user: actor }) && !isOwner(actor))
    throw new FeatureUnavailableError('issue_management', 'The Issue Management dashboard is turned off.');
}

/** Staff who can be assigned issues. */
export function assignableStaff() {
  const accounts = Object.values(S.accounts || {});
  return accounts
    .filter((a) => ['owner', 'administrator', 'developer'].includes(roleOf(a)))
    .map((a) => ({ username: a.username, name: `${a.first} ${a.last}` }));
}

/**
 * @param {any} actor
 * @param {{status?:string, priority?:string, q?:string, assignee?:string}} [filters]
 */
export function listIssues(actor, filters = {}) {
  requireIssueManagement(actor);
  const q = (filters.q || '').trim().toLowerCase();
  return allIssues()
    .filter((i) => !filters.status || filters.status === 'All' || i.status === filters.status)
    .filter((i) => !filters.priority || filters.priority === 'All' || i.priority === filters.priority)
    .filter(
      (i) =>
        !filters.assignee ||
        filters.assignee === 'All' ||
        (filters.assignee === 'Unassigned' ? !i.assignee : i.assignee === filters.assignee),
    )
    .filter((i) => !q || `${i.id} ${i.title} ${i.description} ${i.reporter} ${i.area}`.toLowerCase().includes(q))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/** @param {any} actor @param {string} id */
export function getIssue(actor, id) {
  requireIssueManagement(actor);
  const issue = findIssue(id);
  if (!issue) throw new NotFoundError('That issue was not found.');
  return issue;
}

/** Latest QA result, or null. @param {any} issue */
export const latestQa = (issue) => (issue.qa.length ? issue.qa[issue.qa.length - 1] : null);

/**
 * Change status, priority, severity or assignee. Closing a confirmed defect requires a passing
 * QA result — whether or not the QA Verification interface is switched on.
 * @param {any} actor @param {string} id @param {{status?:string, priority?:string, severity?:string, assignee?:string|null}} patch
 */
export function updateIssue(actor, id, patch) {
  const issue = getIssue(actor, id);
  /** @type {[string, string, any, any][]} */
  const changes = [];
  if (patch.status !== undefined && patch.status !== issue.status) {
    requirePermission(
      actor,
      VERIFIED_CLOSURE_STATUSES.includes(patch.status) || NON_DEFECT_CLOSURES.includes(patch.status)
        ? 'issues.close'
        : 'issues.manage',
    );
    if (!STATUSES.includes(patch.status)) throw new ValidationError({ status: 'Unknown status.' });
    if (VERIFIED_CLOSURE_STATUSES.includes(patch.status) && latestQa(issue)?.result !== 'Pass')
      throw new ValidationError({
        status: 'This defect needs a passing QA verification before it can be resolved or closed.',
      });
    changes.push(['status', 'status', issue.status, patch.status]);
  }
  if (patch.priority !== undefined && patch.priority !== issue.priority) {
    requirePermission(actor, 'issues.manage');
    if (!PRIORITIES.includes(patch.priority)) throw new ValidationError({ priority: 'Unknown priority.' });
    changes.push(['priority', 'priority', issue.priority, patch.priority]);
  }
  if (patch.severity !== undefined && patch.severity !== issue.severity) {
    requirePermission(actor, 'issues.manage');
    if (!SEVERITIES.includes(patch.severity)) throw new ValidationError({ severity: 'Unknown severity.' });
    changes.push(['severity', 'severity', issue.severity, patch.severity]);
  }
  if (patch.assignee !== undefined && (patch.assignee || null) !== issue.assignee) {
    requirePermission(actor, 'issues.assign');
    if (patch.assignee && !assignableStaff().some((s) => s.username === patch.assignee))
      throw new ValidationError({ assignee: 'Choose a staff member.' });
    changes.push(['assignee', 'assignee', issue.assignee, patch.assignee || null]);
  }
  if (!changes.length) return issue;
  const now = Date.now();
  for (const [field, , from, to] of changes) {
    issue[field] = to;
    issue.history.push({ at: now, by: actor.username, field, from, to });
    recordAudit(actor, `issue.${field}_changed`, issue.id, {
      details: `${from ?? 'none'} → ${to ?? 'none'}`,
      issueId: issue.id,
    });
  }
  issue.updatedAt = now;
  saveIssues();
  const statusChange = changes.find((c) => c[0] === 'status');
  if (statusChange) notifyReporter(issue, `Your issue ${issue.id} is now “${statusChange[3]}”.`);
  return issue;
}

/** Internal staff note. Never shown to the reporter. @param {any} actor @param {string} id @param {string} text */
export function addInternalNote(actor, id, text) {
  requirePermission(actor, 'issues.manage');
  const issue = getIssue(actor, id);
  if (!text || text.trim().length < 3) throw new ValidationError({ note: 'Write a note first.' });
  issue.notes.push({ id: 'N-' + (issue.notes.length + 1), at: Date.now(), by: actor.username, text: text.trim() });
  issue.updatedAt = Date.now();
  recordAudit(actor, 'issue.note_added', issue.id, { issueId: issue.id });
  saveIssues();
}

/** Comment visible to the reporter. @param {any} actor @param {string} id @param {string} text */
export function addReporterComment(actor, id, text) {
  requirePermission(actor, 'issues.manage');
  const issue = getIssue(actor, id);
  if (!text || text.trim().length < 3) throw new ValidationError({ comment: 'Write a message first.' });
  issue.comments.push({ at: Date.now(), by: 'The Garden team', text: text.trim() });
  issue.updatedAt = Date.now();
  recordAudit(actor, 'issue.comment_added', issue.id, { issueId: issue.id });
  saveIssues();
  notifyReporter(issue, `The Garden team replied on ${issue.id}.`);
}

/**
 * Record a QA retest. Pass moves the issue to Resolved; Fail moves it to QA Failed.
 * Requires the QA Verification interface flag.
 * @param {any} actor @param {string} id @param {{result:'Pass'|'Fail', environment:string, notes:string}} r
 */
export function recordQaResult(actor, id, r) {
  requirePermission(actor, 'issues.verify');
  if (!isEnabled('issue_qa_verification', { user: actor }))
    throw new FeatureUnavailableError('issue_qa_verification', 'The QA Verification interface is turned off.');
  const issue = getIssue(actor, id);
  /** @type {Record<string,string>} */
  const e = {};
  if (!['Pass', 'Fail'].includes(r.result)) e.result = 'Choose Pass or Fail.';
  if (!r.notes || r.notes.trim().length < 5) e.notes = 'Describe what you tested (at least 5 characters).';
  if (Object.keys(e).length) throw new ValidationError(e);
  const record = {
    id: 'QA-' + (issue.qa.length + 1),
    at: Date.now(),
    by: actor.username,
    result: r.result,
    environment: r.environment,
    notes: r.notes.trim(),
  };
  issue.qa.push(record);
  recordAudit(actor, 'issue.qa_recorded', issue.id, { details: `${r.result} in ${r.environment}`, issueId: issue.id });
  saveIssues();
  const next = r.result === 'Pass' ? 'Resolved' : 'QA Failed';
  if (issue.status !== next) {
    // QA results carry their own permission; status follows automatically.
    const from = issue.status;
    issue.status = next;
    issue.history.push({ at: record.at, by: actor.username, field: 'status', from, to: next });
    issue.updatedAt = record.at;
    recordAudit(actor, 'issue.status_changed', issue.id, {
      details: `${from} → ${next} (QA ${r.result})`,
      issueId: issue.id,
    });
    saveIssues();
    notifyReporter(issue, `Your issue ${issue.id} is now “${next}”.`);
  }
  return record;
}

/** Link a feature flag to an issue (e.g. the flag was turned off while this defect is fixed). */
export function linkFlag(/** @type {any} */ actor, /** @type {string} */ id, /** @type {string} */ key) {
  requirePermission(actor, 'issues.manage');
  if (!getFlagDefinition(key)) throw new ValidationError({ flag: 'Unknown feature flag.' });
  const issue = getIssue(actor, id);
  if (!issue.linkedFlags.includes(key)) issue.linkedFlags.push(key);
  recordAudit(actor, 'issue.flag_linked', issue.id, { details: key, issueId: issue.id });
  saveIssues();
}

/** Counts for the dashboard header. @param {any} actor */
export function issueStats(actor) {
  const list = listIssues(actor);
  const open = list.filter((i) => !CLOSED_STATUSES.includes(i.status));
  return {
    open: open.length,
    critical: open.filter((i) => i.severity === 'Critical' || i.priority === 'P1').length,
    readyForQa: list.filter((i) => i.status === 'Ready for QA').length,
    unassigned: open.filter((i) => !i.assignee).length,
  };
}

/** @param {any} issue @param {string} text */
function notifyReporter(issue, text) {
  const reporter = Object.values(S.accounts || {}).find((a) => a.username === issue.reporter);
  if (!reporter || !isEnabled('issue_notifications', { user: reporter })) return;
  // Respect the reporter's own notification preference.
  if (userData(reporter.username).notifPrefs.issue === false) return;
  notify({ type: 'issue', to: issue.reporter, text, issue: issue.id });
}

/** For views: may this actor change things here? */
export const staffAbilities = (/** @type {any} */ actor) => ({
  manage: can(actor, 'issues.manage'),
  assign: can(actor, 'issues.assign'),
  verify: can(actor, 'issues.verify'),
  close: can(actor, 'issues.close'),
});
