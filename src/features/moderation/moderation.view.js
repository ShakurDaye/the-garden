import { me } from '../../lib/session.js';
import { userData } from '../../lib/user-data.js';
import { recordAudit } from '../../lib/audit.js';
import { can, isOwner, requirePermission } from '../../lib/auth/permissions.js';
import { attempt } from '../../components/ui/service-call.js';
import { requireModerationPermission } from './moderation.service.js';
import { needAccount, openModal, render } from '../../app/runtime.js';
import { emptyState, phead, toast } from '../../components/ui/ui.js';
import { CONFIG } from '../../config/branding.js';
import { notify } from '../notifications/notifications.service.js';
import { findSeed, orig } from '../seeds/seeds.service.js';
import { esc, uid } from '../../lib/dom.js';
import { S, V, persist } from '../../lib/store.js';

/** Moderation entries from the audit log, plus any written by older versions (read-only). */
function moderationLog() {
  const entries = [
    ...(S.audit || [])
      .filter((a) => a.action.startsWith('moderation.'))
      .map((a) => ({
        ts: a.at,
        who: '@' + a.actor,
        msg: `${a.action.replace('moderation.', '')} · ${a.target} · ${a.details}`,
      })),
    ...(S.modLog || []).map((l) => ({ ts: l.ts, who: 'earlier', msg: l.msg })),
  ].sort((a, b) => b.ts - a.ts);
  return entries.length
    ? entries
        .map((l) => `<div class="log">${new Date(l.ts).toLocaleTimeString()} · ${esc(l.who)} · ${esc(l.msg)}</div>`)
        .join('')
    : '<p class="small muted" style="margin:0">No actions recorded yet.</p>';
}

export function moderation() {
  const Q = S.modQueue;
  const pend = Q.filter((q) => q.state === 'pending').length;
  return (
    phead('Moderation') +
    `<div class="sect stack"><p class="sim">Local preview: reports and decisions are stored in this browser until the database is connected. In production every action is enforced on the server and recorded in the audit log.</p>
 <div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))"><div class="stat"><b>${pend}</b><span class="small muted">Pending review</span></div><div class="stat"><b>${Q.filter((q) => q.state === 'approved').length}</b><span class="small muted">Approved</span></div><div class="stat"><b>${Q.filter((q) => q.state === 'removed').length}</b><span class="small muted">Removed</span></div><div class="stat"><b>${S.appeals.length}</b><span class="small muted">Appeals</span></div></div>
 <h2>Review queue</h2>${
   (pend ? '' : emptyState('shield', 'No pending reports.', 'Reported content requiring review will appear here.')) +
   (Q.length
     ? Q.map((q) => {
         const st = S.modStatuses[q.a] || 'Active';
         return `<div class="qitem"><div class="row between"><span class="row"><span class="tag ${q.src === 'AI-flagged' ? 'gold' : 'warn'}">${esc(q.src)}</span><b>@${esc(q.a)}</b><span class="tag ${st === 'Active' ? '' : 'danger'}">${esc(st)}</span></span><span class="tag ${q.state === 'pending' ? '' : q.state === 'approved' ? '' : 'danger'}">${esc(q.state)}</span></div><p style="margin:10px 0 4px">“${esc(q.t)}”</p><p class="small muted">Reason: ${esc(q.reason)} · Prior violations: ${S.modViolations[q.a] || 0}</p>${q.state === 'pending' ? `<div class="row"><button class="btn sm primary" data-act="mod" data-arg="${q.id}|approve">Approve</button><button class="btn sm" data-act="mod" data-arg="${q.id}|remove">Remove content</button><button class="btn sm" data-act="mod" data-arg="${q.id}|warn">Remove + warn</button>${can(S.user, 'moderation.suspend') ? `<button class="btn sm" data-act="mod" data-arg="${q.id}|restrict">Restrict 24h</button><button class="btn sm" data-act="mod" data-arg="${q.id}|suspend">Suspend 7d</button>` : ''}${can(S.user, 'moderation.ban') ? `<button class="btn sm danger" data-act="mod" data-arg="${q.id}|ban">Permanent ban…</button>` : ''}</div>` : `<button class="btn sm ghost" data-act="mod" data-arg="${q.id}|restore">Restore / reopen</button>`}</div>`;
       }).join('')
     : '')
 }
 <h2>Appeals</h2>${S.appeals.length ? S.appeals.map((a) => `<div class="qitem"><b>${esc(a.what)}</b><p class="small muted" style="margin:4px 0">${new Date(a.ts).toLocaleString()} · ${esc(a.state)}</p>${a.state === 'Submitted' ? `<div class="row"><button class="btn sm primary" data-act="appealDecide" data-arg="${a.id}|Upheld for user">Grant appeal</button><button class="btn sm" data-act="appealDecide" data-arg="${a.id}|Decision upheld">Deny</button></div>` : ''}</div>`).join('') : '<p class="small muted">No appeals yet. Trigger a rejected Seed or a demo account restriction, then appeal it.</p>'}
 <h2>Disciplinary rules</h2><div class="card">${CONFIG.discipline.map(([a, b], i) => `<div class="field"><label for="dr${i}">${a}</label><select class="input" id="dr${i}" data-change="modRule" data-rule="${i}" ${isOwner(S.user) ? '' : 'disabled'}>${['Warning', '24-hour posting restriction', '7-day suspension', 'Permanent ban after human review', 'Immediate restriction pending review'].map((o) => `<option ${o === b ? 'selected' : ''}>${o}</option>`).join('')}</select></div>`).join('')}<p class="tiny muted" style="margin:0">Only the Owner can change these rules. AI alone can never issue a permanent ban.</p></div>
 <h2>Moderation log</h2><div class="card">${moderationLog()}</div></div>`
  );
}
export const actions = {
  report: (id) => {
    if (needAccount('report content')) return;
    V.menu = null;
    openModal({ type: 'report', id });
  },
  reportUser: (u) => {
    if (needAccount('report accounts')) return;
    V.menu = null;
    openModal({ type: 'report', user: u });
  },
  mod: (arg) => {
    const [id, act] = arg.split('|');
    const q = S.modQueue.find((x) => x.id === id);
    if (!q) return;
    if (!attempt(() => requireModerationPermission(S.user, act)).ok) return;
    if (act === 'ban' && !arg.endsWith('confirmed')) {
      openModal({
        type: 'confirm',
        title: `Permanently ban @${q.a}?`,
        text: 'Permanent bans require human review. Confirm you have reviewed the violation history and this content. The user will be notified and may appeal.',
        ok: 'I have reviewed · Ban',
        danger: 1,
        act: 'mod',
        arg: id + '|ban|confirmed',
      });
      return;
    }
    const V2 = S.modViolations;
    const set = (s) => (S.modStatuses[q.a] = s);
    if (act === 'approve') {
      q.state = 'approved';
    } else if (act === 'restore') {
      q.state = 'pending';
    } else {
      q.state = 'removed';
      if (act !== 'remove') V2[q.a] = (V2[q.a] || 0) + 1;
      if (act === 'warn') set('Warned');
      if (act === 'restrict') set('Posting Restricted');
      if (act === 'suspend') set('Temporarily Suspended');
      if (act === 'ban') set('Permanently Banned');
    }
    recordAudit(S.user, `moderation.${act}`, '@' + q.a, {
      details: `Queue item ${id}: ${q.reason}${q.src === 'AI-flagged' ? ' (AI-flagged)' : ''}`,
    });
    V.modal = null;
    persist();
    toast(`Recorded: ${act} (demo)`);
    render();
  },
  appealSeed: () => {
    if (needAccount('submit an appeal')) return;
    S.appeals.push({
      id: uid(),
      user: me(),
      what: 'Rejected Seed: ' + (V.lastRejected || '').slice(0, 60),
      ts: Date.now(),
      state: 'Submitted',
    });
    persist();
    toast('Appeal submitted. A moderator will review it (simulated).');
  },
  appealDecide: (arg) => {
    const [id, st] = arg.split('|');
    const a = S.appeals.find((x) => x.id === id);
    if (!a || !['Upheld for user', 'Decision upheld'].includes(st)) return;
    if (!attempt(() => requirePermission(S.user, 'moderation.review')).ok) return;
    a.state = st;
    recordAudit(S.user, 'moderation.appeal_decided', a.user ? '@' + a.user : 'appeal', {
      details: `${a.what} → ${st}`,
    });
    // The appellant's status changes, not the reviewer's.
    if (st === 'Upheld for user' && a.what.startsWith('Account status') && a.user)
      userData(a.user).accountStatus = 'Active';
    notify({
      type: 'mod',
      to: a.user,
      text: `Your appeal was reviewed: ${st === 'Upheld for user' ? 'granted' : 'the original decision stands'}.`,
    });
    persist();
    render();
  },
};
export const forms = {
  report() {
    const r = document.querySelector('[name=rr]:checked').value;
    const m = V.modal;
    const s = m.id && findSeed(m.id);
    S.modQueue.unshift({
      id: uid(),
      src: 'User report',
      a: m.user || (s && s.a),
      t: s ? orig(s).t : '(account report)',
      reason: r,
      state: 'pending',
    });
    S.reports.push({ ts: Date.now(), r });
    V.modal = null;
    persist();
    render();
    toast('Thank you. Your report was sent to the moderator queue (simulated).');
  },
};
export const modals = {
  report: (m) => {
    let b;
    b = `<h2 id="mt">Report ${m.user ? '@' + esc(m.user) : 'this Seed'}</h2><p class="muted small">Reports are reviewed by people. The account will not know who reported them.</p><form data-form="report">${['Bullying or harassment', 'Hate speech or discrimination', 'Threats or violence', 'Sexual content', 'Spam or scam', 'Something else'].map((r, i) => `<label class="radio"><input type="radio" name="rr" value="${r}" ${i === 0 ? 'checked' : ''}>${r}</label>`).join('')}<div class="field"><label for="rp-notes">Details (optional)</label><textarea class="input" id="rp-notes"></textarea></div><button class="btn primary" type="submit" id="rp-submit">Submit report</button></form>`;
    return b;
  },
};

export const changes = {
  /** Disciplinary rules: the Owner only. */
  modRule: (t) => {
    if (!isOwner(S.user)) {
      t.value = CONFIG.discipline[+t.dataset.rule][1];
      return toast('Only the Owner can change disciplinary rules.');
    }
    CONFIG.discipline[+t.dataset.rule][1] = t.value;
    recordAudit(S.user, 'moderation.rule_changed', CONFIG.discipline[+t.dataset.rule][0], { details: t.value });
    persist();
    render();
  },
};
