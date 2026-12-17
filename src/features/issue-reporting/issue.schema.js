// @ts-check
/**
 * Shared issue domain: constants and validation used by both Issue Reporting (members)
 * and Issue Management (staff). One definition, so the two can never disagree.
 */
import { ValidationError } from '../../lib/errors.js';

export const ISSUE_CATEGORIES = Object.freeze([
  'Something is broken',
  'Page looks wrong',
  'Slow or not loading',
  'Accessibility problem',
  'Broken link',
  'Other',
]);
export const ISSUE_AREAS = Object.freeze([
  'Landing page',
  'Log in or sign up',
  'Garden Feed',
  'Plant a Seed',
  'Profiles',
  'Prayer Closet',
  'Bible Study',
  'Fellowship Circles',
  'Notifications',
  'Settings',
  'Somewhere else',
]);
/** Reporter-chosen impact. Staff may adjust it. */
export const SEVERITIES = Object.freeze(['Critical', 'High', 'Medium', 'Low']);
/** Staff-set urgency. */
export const PRIORITIES = Object.freeze(['P1', 'P2', 'P3', 'P4', 'Unset']);
export const STATUSES = Object.freeze([
  'New',
  'Triaged',
  'In Progress',
  'Ready for QA',
  'QA Failed',
  'Resolved',
  'Closed',
  "Won't Fix",
  'Duplicate',
]);
/** Statuses that end work on a confirmed defect and therefore need a passing QA result. */
export const VERIFIED_CLOSURE_STATUSES = Object.freeze(['Resolved', 'Closed']);
/** Closures that are not a fixed defect and need no QA. */
export const NON_DEFECT_CLOSURES = Object.freeze(["Won't Fix", 'Duplicate']);
/** Every status in which work on an issue has ended. */
export const CLOSED_STATUSES = Object.freeze([...VERIFIED_CLOSURE_STATUSES, ...NON_DEFECT_CLOSURES]);
export const KANBAN_COLUMNS = Object.freeze([
  'New',
  'Triaged',
  'In Progress',
  'Ready for QA',
  'QA Failed',
  'Resolved',
  'Closed',
]);

export const LIMITS = Object.freeze({
  titleMin: 8,
  titleMax: 120,
  descriptionMin: 20,
  descriptionMax: 3000,
  stepsMax: 2000,
  maxAttachments: 3,
  maxAttachmentBytes: 10 * 1024 * 1024,
  /** Preview only: larger files keep metadata but not content, to fit browser storage. */
  previewInlineBytes: 1.5 * 1024 * 1024,
});
export const ATTACHMENT_TYPES = Object.freeze([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'video/mp4',
  'video/webm',
  'application/pdf',
  'text/plain',
]);

/**
 * @typedef {Object} IssueAttachment
 * @property {string} name @property {string} type @property {number} size @property {string|null} [dataUrl]
 */
/**
 * @typedef {Object} IssueInput
 * @property {string} title @property {string} category @property {string} area @property {string} severity
 * @property {string} description @property {string} [steps] @property {string} [expected] @property {string} [actual]
 * @property {IssueAttachment[]} [attachments] @property {Record<string,unknown>|null} [diagnostics]
 */

/**
 * Validate a member's issue report. Throws ValidationError with per-field messages.
 * @param {IssueInput} input
 * @param {{attachmentsAllowed:boolean}} opts
 */
export function validateIssueInput(input, { attachmentsAllowed }) {
  /** @type {Record<string,string>} */
  const e = {};
  const title = (input.title || '').trim();
  const description = (input.description || '').trim();
  if (title.length < LIMITS.titleMin) e.title = `Give a short summary of at least ${LIMITS.titleMin} characters.`;
  else if (title.length > LIMITS.titleMax) e.title = `Keep the summary under ${LIMITS.titleMax} characters.`;
  if (!ISSUE_CATEGORIES.includes(input.category)) e.category = 'Choose what kind of problem this is.';
  if (!ISSUE_AREAS.includes(input.area)) e.area = 'Choose where it happened.';
  if (!SEVERITIES.includes(input.severity)) e.severity = 'Choose how much this affects you.';
  if (description.length < LIMITS.descriptionMin)
    e.description = `Describe what happened in at least ${LIMITS.descriptionMin} characters.`;
  else if (description.length > LIMITS.descriptionMax)
    e.description = `Keep the description under ${LIMITS.descriptionMax} characters.`;
  if ((input.steps || '').length > LIMITS.stepsMax) e.steps = `Keep the steps under ${LIMITS.stepsMax} characters.`;
  const files = input.attachments || [];
  if (files.length && !attachmentsAllowed)
    e.attachments = 'Attachments are turned off right now. Remove them to submit.';
  else e.attachments = validateAttachments(files) || '';
  if (!e.attachments) delete e.attachments;
  if (Object.keys(e).length) throw new ValidationError(e);
}

/** @param {IssueAttachment[]} files @returns {string|null} */
export function validateAttachments(files) {
  if (files.length > LIMITS.maxAttachments) return `Attach up to ${LIMITS.maxAttachments} files.`;
  for (const f of files) {
    if (!ATTACHMENT_TYPES.includes(f.type)) return `${f.name}: use PNG, JPEG, GIF, WebP, MP4, WebM, PDF or plain text.`;
    if (f.size > LIMITS.maxAttachmentBytes) return `${f.name}: files must be 10 MB or smaller.`;
  }
  return null;
}

/** Only these diagnostic fields are ever stored. Anything else is dropped. */
export const DIAGNOSTIC_FIELDS = Object.freeze([
  'page',
  'browser',
  'platform',
  'viewport',
  'theme',
  'language',
  'timezone',
  'appVersion',
  'environment',
  'recentErrors',
]);

/**
 * Keep only permitted diagnostic fields, strip URL query strings and cap lengths.
 * @param {Record<string,unknown>|null|undefined} raw
 */
export function sanitizeDiagnostics(raw) {
  if (!raw || typeof raw !== 'object') return null;
  /** @type {Record<string,unknown>} */
  const out = {};
  for (const k of DIAGNOSTIC_FIELDS) {
    if (raw[k] === undefined || raw[k] === null) continue;
    if (k === 'recentErrors')
      out[k] = (Array.isArray(raw[k]) ? raw[k] : []).filter((x) => /^ERR-[A-Z0-9]{6}$/.test(String(x))).slice(0, 5);
    else
      out[k] = String(raw[k])
        .split('?')[0]
        .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email removed]')
        .slice(0, 160);
  }
  return out;
}
