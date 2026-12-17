import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S } from '../../src/lib/store.js';
import { changeFlag } from '../../src/lib/feature-flags.js';
import { submitIssue, listMyIssues, getMyIssue } from '../../src/features/issue-reporting/issue-reporting.service.js';
import { sanitizeDiagnostics } from '../../src/features/issue-reporting/issue.schema.js';
import {
  listIssues,
  getIssue,
  updateIssue,
  recordQaResult,
  addInternalNote,
} from '../../src/features/issue-management/issue-management.service.js';
import { resetState, OWNER, ADMIN, MODERATOR, MEMBER, OTHER_MEMBER, validIssue } from '../fixtures/state.js';

beforeEach(() => resetState());
const setFlag = (key, enabled) =>
  changeFlag(OWNER(), { key, env: 'production', patch: { enabled }, reason: 'Test toggle' });
const png = { name: 'shot.png', type: 'image/png', size: 2048, dataUrl: 'data:image/png;base64,AAAA' };

test('submitting creates a sequential tracking ID and an audit entry', () => {
  const i = submitIssue(MEMBER(), validIssue());
  assert.equal(i.id, 'GRD-0005');
  assert.equal(i.status, 'New');
  assert.equal(submitIssue(MEMBER(), validIssue()).id, 'GRD-0006');
  assert.equal(S.audit.at(-1).action, 'issue.created');
});

test('validation reports field-level errors', () => {
  try {
    submitIssue(MEMBER(), { title: 'x', category: '', area: '', severity: '', description: 'short' });
    assert.fail('should throw');
  } catch (e) {
    assert.deepEqual(Object.keys(e.fields).sort(), ['area', 'category', 'description', 'severity', 'title']);
  }
});

test('signed-out visitors cannot submit', () => {
  assert.throws(() => submitIssue(null, validIssue()), /log in/);
});

test('direct submission is rejected when Website Issue Reporting is off, and existing issues are preserved', () => {
  const before = JSON.stringify(S.issues);
  setFlag('website_issue_reporting', false);
  assert.throws(
    () => submitIssue(MEMBER(), validIssue()),
    (e) => e.code === 'feature_unavailable',
  );
  assert.equal(JSON.stringify(S.issues), before);
  // staff access and QA records remain
  assert.equal(listIssues(OWNER()).length, 4);
  assert.equal(getIssue(ADMIN(), 'GRD-0003').qa.length, 1);
  assert.equal(getIssue(ADMIN(), 'GRD-0001').attachments.length, 1);
  setFlag('website_issue_reporting', true);
  assert.equal(submitIssue(MEMBER(), validIssue()).status, 'New');
});

test('attachments off: text reports still work, attachments are refused', () => {
  setFlag('issue_attachments', false);
  assert.ok(submitIssue(MEMBER(), validIssue()).id);
  assert.throws(
    () => submitIssue(MEMBER(), validIssue({ attachments: [png] })),
    (e) => Boolean(e.fields.attachments),
  );
});

test('attachment rules: type, size and count', () => {
  assert.throws(
    () =>
      submitIssue(
        MEMBER(),
        validIssue({ attachments: [{ name: 'a.exe', type: 'application/x-msdownload', size: 10 }] }),
      ),
    (e) => Boolean(e.fields.attachments),
  );
  assert.throws(
    () => submitIssue(MEMBER(), validIssue({ attachments: [{ ...png, size: 11 * 1024 * 1024 }] })),
    (e) => Boolean(e.fields.attachments),
  );
  assert.throws(
    () => submitIssue(MEMBER(), validIssue({ attachments: [png, png, png, png] })),
    (e) => Boolean(e.fields.attachments),
  );
  assert.equal(submitIssue(MEMBER(), validIssue({ attachments: [png] })).attachments.length, 1);
});

test('diagnostics off: manual submission works and diagnostics are dropped', () => {
  setFlag('issue_diagnostics', false);
  const i = submitIssue(MEMBER(), validIssue({ diagnostics: { page: 'feed' } }));
  assert.equal(i.diagnostics, null);
});

test('diagnostics are reduced to permitted fields', () => {
  const d = sanitizeDiagnostics({
    page: 'feed?token=abc',
    browser: 'Chrome',
    cookie: 'secret',
    email: 'x',
    language: 'me@x.com',
    recentErrors: ['ERR-ABC123', 'bad'],
  });
  assert.deepEqual(d, { page: 'feed', browser: 'Chrome', language: '[email removed]', recentErrors: ['ERR-ABC123'] });
});

test('members see only their own issues, without internal notes', () => {
  const mine = listMyIssues(MEMBER());
  assert.ok(mine.every((i) => ['GRD-0001', 'GRD-0003'].includes(i.id)));
  assert.equal(getMyIssue(MEMBER(), 'GRD-0001').notes, undefined);
  assert.throws(() => getMyIssue(MEMBER(), 'GRD-0002'), /only view issues you reported/);
  assert.throws(() => getMyIssue(OTHER_MEMBER(), 'GRD-0001'), /only view/);
});

test('moderators and members cannot reach centralized Issue Management', () => {
  assert.throws(() => listIssues(MODERATOR()), /permission/);
  assert.throws(() => listIssues(MEMBER()), /permission/);
});

test('Issue Management off: admins lose access, Owner keeps essential access', () => {
  setFlag('issue_management', false);
  assert.throws(
    () => listIssues(ADMIN()),
    (e) => e.code === 'feature_unavailable',
  );
  assert.equal(listIssues(OWNER()).length, 4);
});

test('a defect cannot be closed without a passing QA result — even with the QA interface off', () => {
  setFlag('issue_qa_verification', false);
  assert.throws(
    () => updateIssue(OWNER(), 'GRD-0001', { status: 'Closed' }),
    (e) => Boolean(e.fields.status),
  );
  assert.throws(
    () => recordQaResult(ADMIN(), 'GRD-0001', { result: 'Pass', environment: 'qa', notes: 'Retested fine' }),
    (e) => e.code === 'feature_unavailable',
  );
  // Non-defect closures do not need QA
  assert.equal(updateIssue(OWNER(), 'GRD-0004', { status: "Won't Fix" }).status, "Won't Fix");
});

test('QA pass resolves, then the issue can be closed; QA fail sends it back', () => {
  recordQaResult(ADMIN(), 'GRD-0002', { result: 'Fail', environment: 'qa', notes: 'Still cut off at 320px' });
  assert.equal(getIssue(ADMIN(), 'GRD-0002').status, 'QA Failed');
  recordQaResult(ADMIN(), 'GRD-0001', { result: 'Pass', environment: 'qa', notes: 'Count updates immediately' });
  assert.equal(getIssue(ADMIN(), 'GRD-0001').status, 'Resolved');
  assert.equal(updateIssue(OWNER(), 'GRD-0001', { status: 'Closed' }).status, 'Closed');
});

test('reporter is notified of status changes only while Issue Notifications is on', () => {
  const count = () => S.notifs.filter((n) => n.to === 'newleaf').length;
  updateIssue(OWNER(), 'GRD-0002', { status: 'Ready for QA' });
  assert.equal(count(), 1);
  setFlag('issue_notifications', false);
  updateIssue(OWNER(), 'GRD-0002', { status: 'In Progress' });
  assert.equal(count(), 1);
});

test('internal notes require issues.manage and are audited', () => {
  addInternalNote(ADMIN(), 'GRD-0004', 'Looks like image resizing on the main thread.');
  assert.equal(getIssue(ADMIN(), 'GRD-0004').notes.length, 1);
  assert.equal(S.audit.at(-1).action, 'issue.note_added');
});
