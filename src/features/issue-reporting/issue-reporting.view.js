// Member-facing issue reporting screens: Report an Issue, confirmation, My Reported Issues.
import { S, V } from '../../lib/store.js';
import { esc, sleep } from '../../lib/dom.js';
import { isEnabled } from '../../lib/feature-flags.js';
import { can } from '../../lib/auth/permissions.js';
import { logError } from '../../lib/logger.js';
import { render, go } from '../../app/runtime.js';
import { phead, setErr, busy, toast } from '../../components/ui/ui.js';
import { supportAlternatives, simNote, when } from '../../components/ui/admin.js';
import { ic } from '../../components/icons/icons.js';
import { ISSUE_CATEGORIES, ISSUE_AREAS, SEVERITIES, LIMITS, validateAttachments } from './issue.schema.js';
import { submitIssue, listMyIssues, getMyIssue } from './issue-reporting.service.js';
import { collectDiagnostics } from './diagnostics.js';

const AREA_BY_VIEW = {
  landing: 'Landing page',
  login: 'Log in or sign up',
  register: 'Log in or sign up',
  feed: 'Garden Feed',
  explore: 'Garden Feed',
  seed: 'Garden Feed',
  saved: 'Garden Feed',
  profile: 'Profiles',
  prayer: 'Prayer Closet',
  study: 'Bible Study',
  lesson: 'Bible Study',
  circles: 'Fellowship Circles',
  circle: 'Fellowship Circles',
  notifications: 'Notifications',
  settings: 'Settings',
};
const SEVERITY_HELP = {
  Critical: 'I cannot use The Garden at all',
  High: 'A main feature does not work',
  Medium: 'Something is wrong but I can work around it',
  Low: 'A small or cosmetic problem',
};
const FIELD_IDS = {
  title: 'ri-title',
  category: 'ri-category',
  area: 'ri-area',
  severity: 'ri-severity',
  description: 'ri-description',
  steps: 'ri-steps',
  attachments: 'ri-files',
};

/** Files picked in the form, held until submission. */
let pickedFiles = [];

const statusTag = (s) =>
  `<span class="tag ${['Resolved', 'Closed'].includes(s) ? '' : s === 'QA Failed' ? 'danger' : s === 'New' ? 'gold' : 'warn'}">${esc(s)}</span>`;
export { statusTag };

function fileList() {
  return pickedFiles.length
    ? `<ul class="files">${pickedFiles.map((f, i) => `<li>${ic('image')}<span>${esc(f.name)} <span class="muted tiny">${Math.ceil(f.size / 1024)} KB</span></span><button type="button" class="iconbtn" data-act="issueRemoveFile" data-arg="${i}" aria-label="Remove ${esc(f.name)}">${ic('x')}</button></li>`).join('')}</ul>`
    : '';
}

export function reportIssue() {
  if (V.issueSubmitted) return submitted(V.issueSubmitted);
  const attachments = isEnabled('issue_attachments');
  const diagnostics = isEnabled('issue_diagnostics');
  const area = AREA_BY_VIEW[V.prevView] || '';
  return `${phead('Report an Issue')}
  <div class="sect stack">
  <p style="margin:0">Something on The Garden not working as it should? Tell us what happened and we will look into it. You will get a tracking number.</p>
  ${simNote('Simulated: reports are stored only in this browser and seen only by the demo staff accounts.')}
  <form class="card" data-form="reportIssue" novalidate>
   <div class="err" data-for="ri-form" role="alert"></div>
   <div class="field"><label for="ri-title">Short summary</label><input class="input" id="ri-title" maxlength="${LIMITS.titleMax}" placeholder="e.g. Amen button does not respond on my phone"><div class="err" data-for="ri-title"></div></div>
   <div class="grid2" style="gap:0 12px">
    <div class="field"><label for="ri-category">What kind of problem?</label><select class="input" id="ri-category"><option value="">Choose…</option>${ISSUE_CATEGORIES.map((c) => `<option>${esc(c)}</option>`).join('')}</select><div class="err" data-for="ri-category"></div></div>
    <div class="field"><label for="ri-area">Where did it happen?</label><select class="input" id="ri-area"><option value="">Choose…</option>${ISSUE_AREAS.map((c) => `<option ${c === area ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><div class="err" data-for="ri-area"></div></div>
   </div>
   <fieldset class="field" style="border:0;padding:0;margin:0 0 14px"><legend style="font-weight:600;font-size:14px;margin-bottom:6px">How much does it affect you?</legend>
    ${SEVERITIES.map((s) => `<label class="radio"><input type="radio" name="ri-severity" value="${s}"><span><b>${s}</b> <span class="small muted">· ${SEVERITY_HELP[s]}</span></span></label>`).join('')}
    <div class="err" data-for="ri-severity"></div></fieldset>
   <div class="field"><label for="ri-description">What happened?</label><textarea class="input" id="ri-description" maxlength="${LIMITS.descriptionMax}" placeholder="Describe the problem in your own words."></textarea><div class="err" data-for="ri-description"></div></div>
   <details class="faq" style="margin:0 0 14px"><summary>Add steps and details (optional)</summary><div>
    <div class="field"><label for="ri-steps">Steps to make it happen</label><textarea class="input" id="ri-steps" placeholder="1. Open… 2. Tap…"></textarea><div class="err" data-for="ri-steps"></div></div>
    <div class="grid2" style="gap:0 12px"><div class="field"><label for="ri-expected">What you expected</label><input class="input" id="ri-expected"></div><div class="field"><label for="ri-actual">What happened instead</label><input class="input" id="ri-actual"></div></div>
   </div></details>
   ${attachments ? `<div class="field"><label for="ri-files">Screenshots or recordings (optional)</label><input class="input" id="ri-files" type="file" multiple accept="image/png,image/jpeg,image/gif,image/webp,video/mp4,video/webm,application/pdf,text/plain" data-change="issueFiles"><span class="tiny muted">Up to ${LIMITS.maxAttachments} files, 10 MB each. PNG, JPEG, GIF, WebP, MP4, WebM, PDF or text.</span><div id="ri-filelist">${fileList()}</div><div class="err" data-for="ri-files"></div></div>` : ''}
   ${diagnostics ? `<label class="check" style="margin-bottom:6px"><input type="checkbox" id="ri-diag" checked> <span>Include technical details to help us fix it</span></label><details class="faq" style="margin:0 0 14px"><summary class="small">What gets included</summary><div class="small">Browser and version, device type, screen size, light or dark mode, language, time zone, app version, environment, the page you came from, and reference numbers of recent errors. Never your messages, prayers, passwords or contacts.</div></details>` : ''}
   <button class="btn primary" type="submit" id="ri-btn">${ic('flag')}Submit report</button>
  </form>
  ${supportAlternatives()}
  </div>`;
}

function submitted(id) {
  return `${phead('Report an Issue')}<div class="sect"><div class="card" style="text-align:center">
  <div class="empty" style="padding:10px 0">${ic('check')}<h2 class="serif" style="font-size:28px">Thank you for helping The Garden grow.</h2>
  <p>Your report was received. Your tracking number is</p><p><b class="trackid">${esc(id)}</b></p>
  <p class="small muted">Keep this number if you contact us about it. We may follow up in your notifications.</p></div>
  <div class="row" style="justify-content:center">${isEnabled('my_reported_issues') ? `<button class="btn primary" data-act="go" data-arg="my-issue" data-arg2="${esc(id)}">View this report</button>` : ''}<button class="btn" data-act="issueAnother">Report another issue</button></div>
  </div></div>`;
}

export function myIssues() {
  let list;
  try {
    list = listMyIssues(S.user);
  } catch (e) {
    return `${phead('My Reported Issues')}<div class="empty"><p>${esc(e.message)}</p></div>`;
  }
  const canReport = can(S.user, 'issues.create') && isEnabled('website_issue_reporting');
  const reportBtn = canReport
    ? '<button class="btn primary" data-act="go" data-arg="report-issue">Report an Issue</button>'
    : '';
  return `${phead('My Reported Issues')}
  <div class="sect mi">
  <p class="lock" style="margin:0 0 16px">${ic('lock')}<span>Only you and authorized Garden staff (the Owner, Administrators and Developers) can see your reports.</span></p>
  ${
    list.length
      ? `<ul class="issue-cards">${list
          .map((i) => {
            const latest = i.comments.at(-1);
            return `<li><button class="issue-card" data-act="go" data-arg="my-issue" data-arg2="${esc(i.id)}" aria-label="${esc(i.id)}: ${esc(i.title)}, ${esc(i.status)}">
            <span class="row between"><b class="issue-id">${esc(i.id)}</b>${statusTag(i.status)}</span>
            <span class="issue-title">${esc(i.title)}</span>
            <span class="tiny muted">${esc(i.area)} · Reported ${when(i.createdAt)} · Updated ${when(i.updatedAt)}</span>
            ${latest ? `<span class="issue-update small"><b>Latest update:</b> ${esc(latest.text)}</span>` : ''}
          </button></li>`;
          })
          .join('')}</ul>${reportBtn ? `<div class="row" style="margin-top:16px">${reportBtn}</div>` : ''}`
      : `<div class="empty-state">${ic('flag')}<h2>No reported issues</h2><p>You haven't reported any website issues yet.</p>${reportBtn}</div>`
  }
  </div>`;
}

export function myIssue() {
  let i;
  try {
    i = getMyIssue(S.user, V.arg);
  } catch (e) {
    return `${phead('Reported issue', true)}<div class="empty">${ic('lock')}<p><b>${esc(e.message)}</b></p></div>`;
  }
  return `${phead(esc(i.id), true)}<div class="sect stack">
  <div class="card"><div class="row between"><h2 style="margin:0">${esc(i.title)}</h2>${statusTag(i.status)}</div>
   <p class="small muted">${esc(i.category)} · ${esc(i.area)} · ${esc(i.severity)} · Reported ${when(i.createdAt)}</p>
   <p style="white-space:pre-wrap">${esc(i.description)}</p>
   ${i.steps ? `<h3>Steps</h3><p style="white-space:pre-wrap" class="small">${esc(i.steps)}</p>` : ''}
   ${i.attachments.length ? `<h3>Attachments</h3><ul class="small">${i.attachments.map((a) => `<li>${esc(a.name)}</li>`).join('')}</ul>` : ''}</div>
  <div class="card"><h3>Progress</h3><ol class="timeline">${i.statusHistory.map((h) => `<li><b>${esc(h.to)}</b> <span class="tiny muted">${when(h.at)}</span></li>`).join('')}</ol></div>
  <div class="card"><h3>Messages from The Garden team</h3>${i.comments.length ? i.comments.map((c) => `<div class="entry" style="padding:10px 0"><p style="margin:0">${esc(c.text)}</p><span class="tiny muted">${when(c.at)}</span></div>`).join('') : '<p class="small muted" style="margin:0">No messages yet.</p>'}</div>
  </div>`;
}

export const actions = {
  issueAnother: () => {
    V.issueSubmitted = null;
    pickedFiles = [];
    render();
  },
  issueRemoveFile: (i) => {
    pickedFiles.splice(+i, 1);
    document.getElementById('ri-filelist').innerHTML = fileList();
  },
};

export const changes = {
  /** Read picked files; images small enough are kept so staff can view them in the preview. */
  issueFiles: async (input) => {
    setErr('ri-files', '');
    const added = [...input.files].map((f) => ({ name: f.name, type: f.type, size: f.size, file: f }));
    input.value = '';
    const next = [...pickedFiles, ...added];
    const problem = validateAttachments(next);
    if (problem) {
      setErr('ri-files', problem);
      return;
    }
    for (const f of added) {
      if (f.type.startsWith('image/') && f.size <= LIMITS.previewInlineBytes)
        f.dataUrl = await new Promise((res) => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.readAsDataURL(f.file);
        });
      delete f.file;
    }
    pickedFiles = next;
    document.getElementById('ri-filelist').innerHTML = fileList();
  },
};

export const forms = {
  async reportIssue() {
    const val = (id) => document.getElementById(id)?.value || '';
    Object.values(FIELD_IDS).forEach((id) => setErr(id, ''));
    setErr('ri-form', '');
    const input = {
      title: val('ri-title'),
      category: val('ri-category'),
      area: val('ri-area'),
      severity: document.querySelector('[name=ri-severity]:checked')?.value || '',
      description: val('ri-description'),
      steps: val('ri-steps'),
      expected: val('ri-expected'),
      actual: val('ri-actual'),
      attachments: pickedFiles,
      diagnostics: document.getElementById('ri-diag')?.checked ? collectDiagnostics() : null,
    };
    const btn = document.getElementById('ri-btn');
    busy(btn, 1, 'Sending…');
    await sleep(700);
    busy(btn, 0);
    try {
      const issue = submitIssue(S.user, input);
      pickedFiles = [];
      V.issueSubmitted = issue.id;
      toast(`Report received: ${issue.id}`);
      render();
      scrollTo(0, 0);
    } catch (e) {
      if (e.code === 'validation') {
        for (const [k, m] of Object.entries(e.fields)) setErr(FIELD_IDS[k] || 'ri-form', m);
        document.querySelector('.invalid, [name=ri-severity]')?.focus();
      } else if (e.code === 'feature_unavailable') {
        toast(e.message);
        go('report-issue');
      } else {
        const ref = logError(e, { view: 'report-issue', action: 'submitIssue', user: S.user?.username });
        setErr('ri-form', `We could not send your report. Please try again. Reference: ${ref}`);
      }
    }
  },
};
