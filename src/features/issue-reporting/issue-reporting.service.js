// @ts-check
/**
 * Member-facing issue reporting. Every function re-checks authentication, permission and the
 * relevant feature flags itself, so calling it directly (bypassing the UI) gets the same answer.
 * Production: these run as server actions / API routes under src/app/api/issues.
 */
import { requirePermission } from '../../lib/auth/permissions.js';
import { isEnabled } from '../../lib/feature-flags.js';
import { FeatureUnavailableError, NotFoundError, AuthorizationError } from '../../lib/errors.js';
import { recordAudit } from '../../lib/audit.js';
import { validateIssueInput, sanitizeDiagnostics, LIMITS } from './issue.schema.js';
import { allIssues, findIssue, insertIssue, nextIssueId } from './issue.repository.js';

/**
 * Submit a new issue. Returns the stored issue with its tracking ID.
 * @param {any} actor @param {import('./issue.schema.js').IssueInput} input
 */
export function submitIssue(actor, input) {
  requirePermission(actor, 'issues.create');
  if (!isEnabled('website_issue_reporting', { user: actor }))
    throw new FeatureUnavailableError('website_issue_reporting', 'Issue reporting is turned off right now.');
  const attachmentsAllowed = isEnabled('issue_attachments', { user: actor });
  validateIssueInput(input, { attachmentsAllowed });
  // Diagnostics are optional: if collection is off, they are dropped rather than rejected.
  const diagnostics = isEnabled('issue_diagnostics', { user: actor }) ? sanitizeDiagnostics(input.diagnostics) : null;
  const now = Date.now();
  const issue = {
    id: nextIssueId(),
    reporter: actor.username,
    title: input.title.trim(),
    category: input.category,
    area: input.area,
    severity: input.severity,
    priority: 'Unset',
    status: 'New',
    assignee: null,
    description: input.description.trim(),
    steps: (input.steps || '').trim(),
    expected: (input.expected || '').trim(),
    actual: (input.actual || '').trim(),
    attachments: (input.attachments || []).map((f) => ({
      id: 'ATT-' + Math.random().toString(36).slice(2, 8),
      name: f.name,
      type: f.type,
      size: f.size,
      dataUrl: f.dataUrl && f.size <= LIMITS.previewInlineBytes ? f.dataUrl : null,
    })),
    diagnostics,
    comments: [],
    notes: [],
    qa: [],
    linkedFlags: [],
    history: [{ at: now, by: actor.username, field: 'status', from: null, to: 'New' }],
    createdAt: now,
    updatedAt: now,
  };
  insertIssue(issue);
  recordAudit(actor, 'issue.created', issue.id, { details: issue.title, issueId: issue.id });
  return issue;
}

/** Issues the member reported, newest first. */
export function listMyIssues(/** @type {any} */ actor) {
  requirePermission(actor, 'issues.read.own');
  if (!isEnabled('my_reported_issues', { user: actor })) throw new FeatureUnavailableError('my_reported_issues');
  return allIssues()
    .filter((i) => i.reporter === actor.username)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(toMemberView);
}

/** One of the member's own issues. Other people's issues are refused even by direct ID. */
export function getMyIssue(/** @type {any} */ actor, /** @type {string} */ id) {
  requirePermission(actor, 'issues.read.own');
  if (!isEnabled('my_reported_issues', { user: actor })) throw new FeatureUnavailableError('my_reported_issues');
  const issue = findIssue(id);
  if (!issue) throw new NotFoundError('That issue was not found.');
  if (issue.reporter !== actor.username) throw new AuthorizationError('You can only view issues you reported.');
  return toMemberView(issue);
}

/**
 * What a reporter may see: no internal notes, no staff assignee name, no QA tester notes.
 * @param {any} i
 */
export function toMemberView(i) {
  return {
    id: i.id,
    title: i.title,
    category: i.category,
    area: i.area,
    severity: i.severity,
    status: i.status,
    description: i.description,
    steps: i.steps,
    expected: i.expected,
    actual: i.actual,
    attachments: i.attachments.map((/** @type {any} */ a) => ({ name: a.name, type: a.type, size: a.size })),
    comments: i.comments,
    statusHistory: i.history
      .filter((/** @type {any} */ h) => h.field === 'status')
      .map((/** @type {any} */ h) => ({ at: h.at, to: h.to })),
    createdAt: i.createdAt,
    updatedAt: i.updatedAt,
  };
}
