// Staff Issue Management screens: dashboard (backlog, Kanban, QA queue) and issue details.
import { S, V } from '../../lib/store.js';
import { esc } from '../../lib/dom.js';
import { isEnabled } from '../../lib/feature-flags.js';
import { isOwner, can as canDo } from '../../lib/auth/permissions.js';
import { logError } from '../../lib/logger.js';
import { render, go } from '../../app/runtime.js';
import { phead, toast, setErr } from '../../components/ui/ui.js';
import { envBadge, when } from '../../components/ui/admin.js';
import { ic } from '../../components/icons/icons.js';
import { FLAG_DEFINITIONS, getFlagDefinition } from '../../config/feature-flags.js';
import { ENVIRONMENTS, ENVIRONMENT_LABELS } from '../../config/environment.js';
import { STATUSES, PRIORITIES, SEVERITIES, KANBAN_COLUMNS } from '../issue-reporting/issue.schema.js';
import { statusTag } from '../issue-reporting/issue-reporting.view.js';
import {
  listIssues,
  getIssue,
  updateIssue,
  addInternalNote,
  addReporterComment,
  recordQaResult,
  linkFlag,
  issueStats,
  assignableStaff,
  staffAbilities,
  latestQa,
} from './issue-management.service.js';

const staffName = (u) => {
  const a = S.accounts?.[u];
  return a ? `${a.first} ${a.last}` : u || 'Unassigned';
};
const prioTag = (p) => `<span class="tag ${p === 'P1' ? 'danger' : p === 'P2' ? 'warn' : ''}">${esc(p)}</span>`;
const sel = (id, label, options, value, attrs = '') =>
  `<div class="field"><label for="${id}">${label}</label><select class="input" id="${id}" ${attrs}>${options.map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><div class="err" data-for="${id}"></div></div>`;
const pairs = (arr) => arr.map((x) => [x, x]);

function ownerBanner() {
  return !isEnabled('issue_management') && isOwner(S.user)
    ? '<p class="result hold" style="margin:0 0 12px">The Issue Management dashboard is switched off for staff. You still have essential Owner access.</p>'
    : '';
}

export function adminIssues() {
  const f = V.issueFilters;
  let list, stats;
  try {
    list = listIssues(S.user, f);
    stats = issueStats(S.user);
  } catch (e) {
    return `${phead('Issue Management')}<div class="empty"><p>${esc(e.message)}</p></div>`;
  }
  const kanban = isEnabled('issue_kanban_board');
  const qa = isEnabled('issue_qa_verification');
  if ((V.issueTab === 'kanban' && !kanban) || (V.issueTab === 'qa' && !qa)) V.issueTab = 'backlog';
  const tabs = [
    ['backlog', 'Backlog'],
    ...(kanban ? [['kanban', 'Kanban board']] : []),
    ...(qa ? [['qa', 'QA verification']] : []),
  ];
  const staff = assignableStaff();
  return `${phead('Issue Management')}<div class="sect" style="padding-bottom:0">${ownerBanner()}<div class="row between">${envBadge()}<span class="tiny muted">Simulated data · fictional reports</span></div>
  <div class="grid2 stats" style="margin-top:12px">${[
    ['Open', stats.open],
    ['Critical or P1', stats.critical],
    ['Ready for QA', stats.readyForQa],
    ['Unassigned', stats.unassigned],
  ]
    .map(([l, n]) => `<div class="stat"><b>${n}</b><span class="small muted">${l}</span></div>`)
    .join('')}</div></div>
  <div class="tabs" role="tablist" style="margin-top:14px">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${V.issueTab === k}" data-act="issueTab" data-arg="${k}">${l}</button>`).join('')}</div>
  ${
    V.issueTab === 'kanban'
      ? kanbanBoard(list)
      : V.issueTab === 'qa'
        ? qaQueue(list)
        : `<div class="sect">
   <div class="grid2 filters4">${sel('if-status', 'Status', [['All', 'All statuses'], ...pairs(STATUSES)], f.status, 'data-change="issueFilter" data-key="status"')}${sel('if-priority', 'Priority', [['All', 'All priorities'], ...pairs(PRIORITIES)], f.priority, 'data-change="issueFilter" data-key="priority"')}${sel('if-assignee', 'Assignee', [['All', 'Anyone'], ['Unassigned', 'Unassigned'], ...staff.map((s) => [s.username, s.name])], f.assignee, 'data-change="issueFilter" data-key="assignee"')}<div class="field"><label for="if-q">Search</label><input class="input" id="if-q" type="search" placeholder="ID, title, reporter" value="${esc(f.q)}" data-input="issueSearch"></div></div>
   <div id="backlog">${backlogTable(list)}</div></div>`
  }`;
}

export function backlogTable(list) {
  if (!list.length) return '<div class="empty"><p>No issues match these filters.</p></div>';
  return `<div class="scroll"><table class="stack issues"><thead><tr><th>ID</th><th>Summary</th><th>Status</th><th>Priority</th><th>Severity</th><th>Assignee</th><th>Updated</th></tr></thead><tbody>
  ${list.map((i) => `<tr><td><a href="#" data-act="go" data-arg="admin-issue" data-arg2="${i.id}"><b>${i.id}</b></a></td><td>${esc(i.title)}<br><span class="tiny muted">@${esc(i.reporter)} · ${esc(i.area)}</span></td><td>${statusTag(i.status)}</td><td>${prioTag(i.priority)}</td><td>${esc(i.severity)}</td><td>${esc(i.assignee ? staffName(i.assignee) : 'Unassigned')}</td><td class="tiny">${when(i.updatedAt)}</td></tr>`).join('')}
  </tbody></table></div>`;
}

function kanbanBoard(list) {
  const can = staffAbilities(S.user);
  return `<div class="kanban" role="region" aria-label="Kanban board">${KANBAN_COLUMNS.map((col) => {
    const cards = list.filter((i) => i.status === col);
    return `<section class="kcol" aria-label="${esc(col)}"><h3>${esc(col)} <span class="muted small">${cards.length}</span></h3>${
      cards
        .map(
          (i) =>
            `<article class="kcard"><a href="#" data-act="go" data-arg="admin-issue" data-arg2="${i.id}"><b>${i.id}</b></a> ${prioTag(i.priority)}<p class="small" style="margin:6px 0">${esc(i.title)}</p><span class="tiny muted">${esc(i.assignee ? staffName(i.assignee) : 'Unassigned')}</span>${
              can.manage
                ? `<label class="sr" for="mv-${i.id}">Move ${i.id}</label><select class="input sm" id="mv-${i.id}" data-change="issueMove" data-id="${i.id}"><option value="">Move to…</option>${STATUSES.filter(
                    (s) => s !== i.status,
                  )
                    .map((s) => `<option>${esc(s)}</option>`)
                    .join('')}</select>`
                : ''
            }</article>`,
        )
        .join('') || '<p class="tiny muted">Empty</p>'
    }</section>`;
  }).join(
    '',
  )}</div><p class="tiny muted" style="padding:0 18px">The backlog table shows the same issues and stays available if the board is switched off.</p>`;
}

function qaQueue(list) {
  const ready = list.filter((i) => ['Ready for QA', 'QA Failed'].includes(i.status));
  return `<div class="sect"><p class="small muted">Retest fixes before they are resolved. A defect cannot be resolved or closed without a passing result.</p>
  ${ready.length ? ready.map((i) => `<div class="qitem"><div class="row between"><span><b>${i.id}</b> ${esc(i.title)}</span>${statusTag(i.status)}</div><p class="small muted" style="margin:6px 0">Last QA: ${latestQa(i) ? `${latestQa(i).result} by ${esc(staffName(latestQa(i).by))}, ${when(latestQa(i).at)}` : 'not tested yet'}</p><button class="btn sm primary" data-act="go" data-arg="admin-issue" data-arg2="${i.id}">Open and retest</button></div>`).join('') : '<div class="empty"><p>Nothing is waiting for QA.</p></div>'}</div>`;
}

export function adminIssue() {
  let i;
  try {
    i = getIssue(S.user, V.arg);
  } catch (e) {
    return `${phead('Issue details', true)}<div class="empty"><p>${esc(e.message)}</p></div>`;
  }
  const can = staffAbilities(S.user);
  const staff = assignableStaff();
  const qaOn = isEnabled('issue_qa_verification');
  const canReadFlags = canDo(S.user, 'features.read');
  const d = i.diagnostics;
  return `${phead(`${esc(i.id)}`, true)}<div class="sect stack">${ownerBanner()}<div class="row between">${envBadge()}<span class="tiny muted">Reported by @${esc(i.reporter)} · ${when(i.createdAt)}</span></div>
  <div class="card"><h2 style="margin-top:0">${esc(i.title)}</h2><p class="small muted">${esc(i.category)} · ${esc(i.area)}</p>
   <div class="grid2" style="gap:0 12px">
    ${sel('id-status', 'Status', pairs(STATUSES), i.status, `data-change="issueField" data-field="status" ${can.manage || can.close ? '' : 'disabled'}`)}
    ${sel('id-priority', 'Priority', pairs(PRIORITIES), i.priority, `data-change="issueField" data-field="priority" ${can.manage ? '' : 'disabled'}`)}
    ${sel('id-severity', 'Severity', pairs(SEVERITIES), i.severity, `data-change="issueField" data-field="severity" ${can.manage ? '' : 'disabled'}`)}
    ${sel('id-assignee', 'Assignee', [['', 'Unassigned'], ...staff.map((s) => [s.username, s.name])], i.assignee || '', `data-change="issueField" data-field="assignee" ${can.assign ? '' : 'disabled'}`)}
   </div>
   <h3>What happened</h3><p style="white-space:pre-wrap">${esc(i.description)}</p>
   ${i.steps ? `<h3>Steps</h3><p class="small" style="white-space:pre-wrap">${esc(i.steps)}</p>` : ''}
   ${i.expected || i.actual ? `<div class="grid2"><div><h3>Expected</h3><p class="small">${esc(i.expected || '—')}</p></div><div><h3>Actual</h3><p class="small">${esc(i.actual || '—')}</p></div></div>` : ''}
  </div>
  <div class="card"><h3>Attachments</h3>${i.attachments.length ? `<div class="attgrid">${i.attachments.map((a) => `<figure>${a.dataUrl ? `<img src="${esc(a.dataUrl)}" alt="${esc(a.name)}">` : `<div class="attph">${ic(a.type.startsWith('video') ? 'eye' : 'image')}</div>`}<figcaption class="tiny">${esc(a.name)} · ${Math.ceil(a.size / 1024)} KB${a.dataUrl ? '' : '<br><span class="muted">File content not kept in the preview</span>'}</figcaption></figure>`).join('')}</div>` : '<p class="small muted" style="margin:0">None.</p>'}</div>
  <div class="card"><h3>Diagnostics</h3>${
    d
      ? `<table class="kv">${Object.entries(d)
          .map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(Array.isArray(v) ? v.join(', ') || 'none' : v)}</td></tr>`)
          .join('')}</table>`
      : '<p class="small muted" style="margin:0">Not included with this report.</p>'
  }</div>
  <div class="card"><h3>QA verification</h3>
   ${i.qa.length ? `<ul class="qalist">${i.qa.map((q) => `<li><span class="tag ${q.result === 'Pass' ? '' : 'danger'}">${q.result}</span> ${esc(ENVIRONMENT_LABELS[q.environment] || q.environment)} · ${esc(staffName(q.by))} · ${when(q.at)}<br><span class="small">${esc(q.notes)}</span></li>`).join('')}</ul>` : '<p class="small muted">No QA results yet.</p>'}
   ${
     qaOn && can.verify
       ? `<form data-form="issueQa" data-id="${i.id}" novalidate><div class="grid2" style="gap:0 12px">${sel(
           'qa-result',
           'Result',
           [
             ['', 'Choose…'],
             ['Pass', 'Pass'],
             ['Fail', 'Fail'],
           ],
           '',
         )}${sel(
           'qa-env',
           'Tested in',
           ENVIRONMENTS.map((e) => [e, ENVIRONMENT_LABELS[e]]),
           'qa',
         )}</div><div class="field"><label for="qa-notes">What you tested</label><textarea class="input" id="qa-notes" placeholder="Steps retested, devices, outcome"></textarea><div class="err" data-for="qa-notes"></div></div><button class="btn primary" type="submit">Record QA result</button></form>`
       : `<p class="small muted" style="margin:0">${qaOn ? 'You do not have permission to record QA results.' : 'The QA Verification interface is switched off. Defects still need a passing QA result before they can be resolved or closed.'}</p>`
   }
  </div>
  <div class="card"><h3>Message the reporter</h3><p class="tiny muted">Visible to @${esc(i.reporter)} on their report.</p>
   ${i.comments.map((c) => `<div class="entry" style="padding:8px 0"><p style="margin:0">${esc(c.text)}</p><span class="tiny muted">${when(c.at)}</span></div>`).join('')}
   ${can.manage ? `<form data-form="issueComment" data-id="${i.id}" novalidate><div class="field"><label class="sr" for="ic-text">Message</label><textarea class="input" id="ic-text" placeholder="e.g. Thanks! We have found the cause."></textarea><div class="err" data-for="ic-text"></div></div><button class="btn sm" type="submit">Send message</button></form>` : ''}</div>
  <div class="card notes"><h3>${ic('lock')} Internal notes</h3><p class="tiny muted">Staff only. Never shown to the reporter.</p>
   ${i.notes.map((n) => `<div class="entry" style="padding:8px 0"><p style="margin:0;white-space:pre-wrap">${esc(n.text)}</p><span class="tiny muted">${esc(staffName(n.by))} · ${when(n.at)}</span></div>`).join('')}
   ${can.manage ? `<form data-form="issueNote" data-id="${i.id}" novalidate><div class="field"><label class="sr" for="in-text">Internal note</label><textarea class="input" id="in-text" placeholder="Investigation notes, root cause, links"></textarea><div class="err" data-for="in-text"></div></div><button class="btn sm" type="submit">Add note</button></form>` : ''}</div>
  <div class="card"><h3>Related feature flags</h3>
   ${i.linkedFlags.length ? `<ul class="small">${i.linkedFlags.map((k) => `<li><code>${esc(k)}</code> · ${esc(getFlagDefinition(k)?.name || k)} · ${isEnabled(k) ? 'On' : 'Off'}</li>`).join('')}</ul>` : '<p class="small muted">None linked.</p>'}
   ${flagChanges(i.id)}
   ${can.manage ? `<div class="row"><label class="sr" for="lf-key">Flag to link</label><select class="input" id="lf-key" style="max-width:280px">${FLAG_DEFINITIONS.map((f) => `<option value="${f.key}">${esc(f.name)}</option>`).join('')}</select><button class="btn sm" data-act="issueLinkFlag" data-arg="${i.id}">Link flag</button>${canReadFlags ? `<button class="btn sm ghost" data-act="go" data-arg="feature-management" data-arg2="${i.id}">Change a flag for this issue</button>` : ''}</div>` : ''}</div>
  <div class="card"><h3>History</h3><ol class="timeline">${i.history.map((h) => `<li><b>${esc(h.field)}</b>: ${esc(h.field === 'assignee' ? staffName(h.from) : (h.from ?? '—'))} → ${esc(h.field === 'assignee' ? staffName(h.to) : (h.to ?? '—'))} <span class="tiny muted">${esc(staffName(h.by))} · ${when(h.at)}</span></li>`).join('')}</ol></div>
  </div>`;
}

/** Feature flag changes recorded against this issue. */
function flagChanges(id) {
  const list = (S.flagHistory || []).filter((h) => h.issueId === id);
  return list.length
    ? `<p class="small"><b>Flag changes linked to this issue:</b></p><ul class="small">${list.map((h) => `<li>${esc(h.id)} · ${esc(getFlagDefinition(h.key)?.name || h.key)} in ${esc(ENVIRONMENT_LABELS[h.env])} · ${h.after.enabled ? 'On' : 'Off'} · ${when(h.at)}</li>`).join('')}</ul>`
    : '';
}

/** Run a service call; show validation messages in place and log anything unexpected. */
function attempt(fn, fieldMap = {}) {
  try {
    fn();
    return true;
  } catch (e) {
    if (e.code === 'validation') {
      for (const [k, m] of Object.entries(e.fields)) setErr(fieldMap[k] || '', m);
      toast(Object.values(e.fields)[0] || e.message);
    } else if (['forbidden', 'feature_unavailable', 'not_found', 'unauthenticated'].includes(e.code)) toast(e.message);
    else toast(`Something went wrong. Reference: ${logError(e, { view: V.view, user: S.user?.username })}`);
    return false;
  }
}

export const actions = {
  issueTab: (k) => {
    V.issueTab = k;
    render();
  },
  issueLinkFlag: (id) => {
    if (attempt(() => linkFlag(S.user, id, document.getElementById('lf-key').value))) {
      toast('Flag linked');
      render();
    }
  },
};

export const changes = {
  issueFilter: (el) => {
    V.issueFilters[el.dataset.key] = el.value;
    render();
  },
  issueField: (el) => {
    const ok = attempt(() => updateIssue(S.user, V.arg, { [el.dataset.field]: el.value || null }), {
      [el.dataset.field]: el.id,
    });
    if (ok) toast('Issue updated');
    render();
  },
  issueMove: (el) => {
    if (!el.value) return;
    if (attempt(() => updateIssue(S.user, el.dataset.id, { status: el.value })))
      toast(`${el.dataset.id} moved to ${el.value}`);
    render();
  },
};

export const inputs = {
  issueSearch: (el) => {
    V.issueFilters.q = el.value;
    try {
      document.getElementById('backlog').innerHTML = backlogTable(listIssues(S.user, V.issueFilters));
    } catch {
      /* access re-checked on next render */
    }
  },
};

export const forms = {
  issueQa(f) {
    const r = {
      result: document.getElementById('qa-result').value,
      environment: document.getElementById('qa-env').value,
      notes: document.getElementById('qa-notes').value,
    };
    if (attempt(() => recordQaResult(S.user, f.dataset.id, r), { result: 'qa-result', notes: 'qa-notes' })) {
      toast(`QA ${r.result} recorded`);
      render();
    }
  },
  issueNote(f) {
    if (
      attempt(() => addInternalNote(S.user, f.dataset.id, document.getElementById('in-text').value), {
        note: 'in-text',
      })
    ) {
      document.getElementById('in-text').value = '';
      toast('Note added');
      render();
    }
  },
  issueComment(f) {
    if (
      attempt(() => addReporterComment(S.user, f.dataset.id, document.getElementById('ic-text').value), {
        comment: 'ic-text',
      })
    ) {
      document.getElementById('ic-text').value = '';
      toast('Message sent to the reporter');
      render();
    }
  },
};
export { go };
