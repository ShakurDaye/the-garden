// @ts-check
/**
 * Data access for website issues. The only module that touches issue storage.
 * Preview: browser state. Production: Supabase tables `website_issues`, `issue_attachments`,
 * `issue_status_history`, `issue_comments`, `issue_internal_notes`, `qa_verification_results`
 * (see supabase/migrations/0001_initial_schema.sql), called from server code only.
 */
import { S, persist } from '../../lib/store.js';

/** @returns {any[]} */
export const allIssues = () => (S.issues ||= []);
/** @param {string} id */
export const findIssue = (id) => allIssues().find((i) => i.id === String(id).toUpperCase());

/** Sequential tracking IDs: GRD-0001, GRD-0002, … Never reuses a number already taken. */
export function nextIssueId() {
  const highest = allIssues().reduce((m, i) => Math.max(m, Number(String(i.id).slice(4)) || 0), 0);
  S.issueSeq = Math.max(S.issueSeq || 0, highest) + 1;
  return 'GRD-' + String(S.issueSeq).padStart(4, '0');
}

/** @param {any} issue */
export function insertIssue(issue) {
  allIssues().push(issue);
  persist();
  return issue;
}

/** Persist changes made to an issue object. */
export const saveIssues = () => persist();
