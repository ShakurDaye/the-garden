// Owner Control Center: real platform statistics and Closed Beta access management.
// User Management, Staff Management, Emergency Controls and Maintenance Mode are not built yet.
import { S } from '../../lib/store.js';
import { usesSupabase } from '../../config/backend.js';
import { remoteOwnerControlCenter } from './owner-remote.view.js';
import { esc } from '../../lib/dom.js';
import { can } from '../../lib/auth/permissions.js';
import { isEnabled } from '../../lib/feature-flags.js';
import { logError } from '../../lib/logger.js';
import { render } from '../../app/runtime.js';
import { emptyState, phead, toast } from '../../components/ui/ui.js';
import { envBadge, when } from '../../components/ui/admin.js';
import { attempt } from '../../components/ui/service-call.js';
import { ic } from '../../components/icons/icons.js';
import { ownerMetrics, registrationsByDay } from './analytics.service.js';
import {
  INVITATION_TTL_DAYS,
  allInvitations,
  betaTesters,
  createInvitation,
  invitationState,
  registrationAvailability,
  revokeInvitation,
  setTesterAccess,
} from '../beta-access/beta-access.service.js';

/** The link a tester opens to register with their invitation. @param {string} code */
export const invitationLink = (code) =>
  typeof location === 'undefined' ? `#register--${code}` : `${location.origin}${location.pathname}#register--${code}`;

function metricsSection() {
  let data, days;
  try {
    data = ownerMetrics(S.user);
    days = registrationsByDay(S.user);
  } catch (e) {
    // Never show zeros when the numbers could not be calculated.
    const ref = logError(e, { view: 'owner' });
    return `<div class="card"><p class="result no" role="alert" style="margin:0">Statistics are unavailable right now. Reference: ${esc(ref)}</p><button class="btn sm" data-act="go" data-arg="owner" style="margin-top:10px">Try again</button></div>`;
  }
  return renderMetrics(data, days);
}

/**
 * Statistic cards, the registrations chart and the definitions. Shared with the database-backed page.
 * @param {{groups:{title:string, metrics:{key:string,label:string,value:number,definition:string}[]}[]}} data
 * @param {{day:number,count:number}[]} days
 */
export function renderMetrics(data, days) {
  const groups = data.groups
    .map(
      (g) =>
        `<h2>${esc(g.title)}</h2><div class="grid2 stats">${g.metrics
          .map(
            (m) =>
              `<div class="stat" data-metric="${esc(m.key)}"><b>${m.value.toLocaleString()}</b><span class="small muted">${esc(m.label)}</span></div>`,
          )
          .join('')}</div>`,
    )
    .join('');
  const total = days.reduce((n, d) => n + d.count, 0);
  const max = Math.max(1, ...days.map((d) => d.count));
  const chart =
    total < 2
      ? emptyState('user', 'Not enough data yet.', 'Daily registrations will be charted once people start joining.')
      : `<div class="regchart" role="img" aria-label="${esc(days.map((d) => `${new Date(d.day).toLocaleDateString()}: ${d.count}`).join('; '))}">${days
          .map(
            (d) =>
              `<div class="regbar" title="${esc(new Date(d.day).toLocaleDateString())}: ${d.count}"><i style="height:${(d.count / max) * 100}%"></i><span class="tiny muted">${new Date(d.day).getDate()}</span></div>`,
          )
          .join('')}</div>`;
  const defs = data.groups
    .flatMap((g) => g.metrics)
    .map((m) => `<li><b>${esc(m.label)}:</b> ${esc(m.definition)}</li>`)
    .join('');
  return `${groups}<h2>Registrations, last 14 days</h2><div class="card">${chart}</div>
  <details class="faq"><summary>How these numbers are calculated</summary><div><ul class="small" style="margin:0;padding-left:18px">${defs}</ul></div></details>`;
}

const stateTag = (st) =>
  `<span class="tag ${st === 'Accepted' ? '' : st === 'Pending' ? 'gold' : 'danger'}">${esc(st)}</span>`;

function invitationRow(inv) {
  const st = invitationState(inv);
  const link = st === 'Pending' ? invitationLink(inv.code) : '';
  return `<div class="qitem" data-invitation="${esc(inv.id)}"><div class="row between"><span><b>${esc(inv.id)}</b> ${inv.email ? esc(inv.email) : '<span class="muted">No email recorded</span>'}</span>${stateTag(st)}</div>
  <p class="small muted" style="margin:4px 0">Created ${when(inv.createdAt)} by @${esc(inv.createdBy)} · ${st === 'Accepted' ? `Used by @${esc(inv.acceptedBy)} ${when(inv.acceptedAt)}` : st === 'Revoked' ? `Revoked ${when(inv.revokedAt)}` : `Expires ${when(inv.expiresAt)}`}${inv.note ? ` · ${esc(inv.note)}` : ''}</p>
  ${link ? `<div class="row"><label class="sr" for="link-${esc(inv.id)}">Invitation link for ${esc(inv.id)}</label><input class="input" id="link-${esc(inv.id)}" readonly value="${esc(link)}" style="flex:1"><button class="btn sm" data-act="copyInvite" data-arg="${esc(inv.id)}">Copy link</button><button class="btn sm danger" data-act="revokeInvite" data-arg="${esc(inv.id)}">Revoke</button></div>` : ''}</div>`;
}

function betaSection() {
  if (!can(S.user, 'beta.manage')) return '';
  const avail = registrationAvailability();
  const closed = isEnabled('closed_beta_mode', { user: null });
  const invites = isEnabled('beta_invitations', { user: null });
  const reg = isEnabled('new_user_registration', { user: null });
  const all = [...allInvitations()].sort((a, b) => b.createdAt - a.createdAt);
  const pending = all.filter((i) => invitationState(i) === 'Pending');
  const accepted = all.filter((i) => invitationState(i) === 'Accepted');
  const other = all.filter((i) => !['Pending', 'Accepted'].includes(invitationState(i)));
  const testers = betaTesters().sort((a, b) => (b.joined || 0) - (a.joined || 0));
  const onOff = (b) => `<span class="tag ${b ? '' : 'danger'}">${b ? 'On' : 'Off'}</span>`;
  const list = (items, empty) =>
    items.length ? items.map(invitationRow).join('') : `<p class="small muted" style="margin:0">${empty}</p>`;
  return `<h2 id="beta">Beta Access Management</h2>
  <div class="card stack">
   <div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
    <div><span class="small muted">Closed Beta Mode</span><br>${onOff(closed)}</div>
    <div><span class="small muted">Beta Invitations</span><br>${onOff(invites)}</div>
    <div><span class="small muted">New User Registration</span><br>${onOff(reg)}</div>
    <div><span class="small muted">Registration right now</span><br><b>${avail.mode === 'invite' ? 'Invitation only' : avail.mode === 'public' ? 'Open to the public' : 'Closed'}</b></div>
   </div>
   <p class="small muted" style="margin:0">Change these in <a href="#" data-act="go" data-arg="feature-management">Feature Management</a>. Turning Closed Beta Mode off also turns registration off; opening public registration is a separate Owner decision.</p>
  </div>
  <div class="card"><h3>Invite a tester</h3>
   <form data-form="createInvite" novalidate><div class="grid2" style="gap:0 12px">
    <div class="field"><label for="inv-email">Tester’s email (optional, for your records)</label><input class="input" id="inv-email" type="email" autocomplete="off"><div class="err" data-for="inv-email"></div></div>
    <div class="field"><label for="inv-note">Note (optional)</label><input class="input" id="inv-note" maxlength="120"><div class="err" data-for="inv-note"></div></div></div>
    <button class="btn primary" type="submit" ${invites ? '' : 'disabled'}>${ic('plus')}Create invitation</button>
    <p class="small muted" style="margin:8px 0 0">Each invitation is a single-use link that expires after ${INVITATION_TTL_DAYS} days. Send it to the tester yourself. Testers get ordinary Member permissions.${invites ? '' : ' Beta Invitations is switched off.'}</p>
   </form></div>
  <h3>Pending invitations (${pending.length})</h3>${list(pending, 'No pending invitations.')}
  <h3>Accepted invitations (${accepted.length})</h3>${list(accepted, 'No invitations have been used yet.')}
  ${other.length ? `<details class="faq"><summary>Expired and revoked (${other.length})</summary><div>${other.map(invitationRow).join('')}</div></details>` : ''}
  <h3>Beta testers (${testers.length})</h3>${
    testers.length
      ? `<div class="scroll"><table class="stack issues"><thead><tr><th>Tester</th><th>Joined</th><th>Last sign-in</th><th>Access</th><th></th></tr></thead><tbody>${testers
          .map((a) => {
            const paused = a.betaAccess === 'Paused';
            return `<tr><td><b>${esc(`${a.first} ${a.last}`)}</b><br><span class="tiny muted">@${esc(a.username)}</span></td><td>${when(a.joined)}</td><td>${when(a.lastSignIn)}</td><td>${paused ? '<span class="tag danger">Paused</span>' : '<span class="tag">Active</span>'}</td><td><button class="btn sm" data-act="testerAccess" data-arg="${esc(a.username)}">${paused ? 'Restore access' : 'Pause access'}</button></td></tr>`;
          })
          .join('')}</tbody></table></div>`
      : '<p class="small muted">No testers have joined yet.</p>'
  }`;
}

export function ownerControlCenter() {
  if (usesSupabase()) return remoteOwnerControlCenter();
  return `${phead('Owner Control Center')}<div class="sect stack">
  <div class="row between">${envBadge()}</div>
  <p class="sim">Local preview: these numbers come from the records stored in this browser. When the database is connected they will come from the shared database.</p>
  ${metricsSection()}
  ${betaSection()}
  <p class="note">Still to come in the Owner Control Center: User Management, Staff Management, Emergency Controls and Maintenance Mode.</p></div>`;
}

export const actions = {
  copyInvite: async (id) => {
    const input = /** @type {HTMLInputElement|null} */ (document.getElementById('link-' + id));
    if (!input) return;
    try {
      await navigator.clipboard.writeText(input.value);
      toast('Invitation link copied');
    } catch (e) {
      input.select();
      toast('Press Ctrl+C (or Cmd+C) to copy the selected link');
    }
  },
  revokeInvite: (id) => {
    if (attempt(() => revokeInvitation(S.user, id)).ok) {
      toast('Invitation revoked');
      render();
    }
  },
  testerAccess: (username) => {
    const acct = S.accounts[username];
    const allow = acct?.betaAccess === 'Paused';
    if (attempt(() => setTesterAccess(S.user, username, allow)).ok) {
      toast(allow ? 'Access restored' : 'Access paused');
      render();
    }
  },
};

export const forms = {
  createInvite() {
    const email = /** @type {HTMLInputElement} */ (document.getElementById('inv-email')).value;
    const note = /** @type {HTMLInputElement} */ (document.getElementById('inv-note')).value;
    const r = attempt(() => createInvitation(S.user, { email, note }), { email: 'inv-email', note: 'inv-note' });
    if (!r.ok) return;
    toast(`Invitation ${r.value.id} created. Copy the link and send it to your tester.`);
    render();
    document.getElementById('link-' + r.value.id)?.focus();
  },
};
