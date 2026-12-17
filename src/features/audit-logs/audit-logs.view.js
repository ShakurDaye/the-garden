// Audit Logs: administrative actions (append-only) and protected application error logs.
import { S, V } from '../../lib/store.js';
import { esc } from '../../lib/dom.js';
import { render } from '../../app/runtime.js';
import { phead } from '../../components/ui/ui.js';
import { envBadge, when, simNote } from '../../components/ui/admin.js';

const TABS = [
  ['all', 'All actions', () => true],
  [
    'flags',
    'Feature flags',
    (a) =>
      a.action.startsWith('feature_flag') ||
      a.action.startsWith('environment') ||
      a.action.startsWith('staff') ||
      a.action.startsWith('support'),
  ],
  ['issues', 'Issues', (a) => a.action.startsWith('issue')],
  ['moderation', 'Moderation', (a) => a.action.startsWith('moderation')],
];

export function auditLogs() {
  const tab = V.auditTab;
  const logs = tab === 'errors';
  const filter = (TABS.find((t) => t[0] === tab) || TABS[0])[2];
  const rows = (S.audit || []).filter(filter).slice().reverse();
  return `${phead('Audit Logs')}<div class="sect" style="padding-bottom:0"><div class="row between">${envBadge()}${simNote('Simulated: kept in this browser. Production logs are append-only and written by the server.')}</div></div>
  <div class="tabs" role="tablist" style="margin-top:12px">${[...TABS.map((t) => [t[0], t[1]]), ['errors', 'Application errors']].map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" data-act="auditTab" data-arg="${k}">${l}</button>`).join('')}</div>
  <div class="sect">${logs ? errorTable() : rows.length ? `<div class="scroll"><table class="stack"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Details</th><th>Issue</th><th>Env</th></tr></thead><tbody>${rows.map((a) => `<tr><td class="tiny">${when(a.at)}<br>${esc(a.id)}</td><td>@${esc(a.actor)}<br><span class="tiny muted">${esc(a.role)}</span></td><td><code class="tiny">${esc(a.action)}</code></td><td>${esc(a.target)}</td><td class="small">${esc(a.details)}</td><td>${a.issueId ? `<a href="#" data-act="go" data-arg="admin-issue" data-arg2="${esc(a.issueId)}">${esc(a.issueId)}</a>` : '—'}</td><td class="tiny">${esc(a.env)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><p>No entries yet.</p></div>'}</div>`;
}

function errorTable() {
  const rows = (S.appLogs || []).slice().reverse();
  return `<p class="small muted">Captured by the application logger whether or not Issue Reporting is on. Stack details are for staff only.</p>${rows.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Reference</th><th>When</th><th>Message</th><th>Where</th></tr></thead><tbody>${rows.map((l) => `<tr><td><code>${esc(l.id)}</code></td><td class="tiny">${when(l.at)}</td><td class="small">${esc(l.message)}<details><summary class="tiny">Stack</summary><pre class="tiny">${esc(l.stack)}</pre></details></td><td class="tiny">${esc(l.context.view || '—')} ${esc(l.context.action || '')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty"><p>No application errors recorded.</p></div>'}
  <button class="btn sm ghost" data-act="auditTestError">Record a test error</button>`;
}

export const actions = {
  auditTab: (k) => {
    V.auditTab = k;
    render();
  },
  /** Demonstrates logging independent of Issue Reporting. */
  auditTestError: () => {
    setTimeout(() => {
      throw new Error('Test error from Audit Logs (demonstration)');
    });
    setTimeout(render, 50);
  },
};
