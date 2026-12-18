// Owner Control Center backed by the beta database (Supabase). Same layout as the local page:
// statistics from owner_metrics(), registrations from profiles, Beta Access Management through
// the database functions. Data loads when the page opens; "Refresh" loads it again.
import { S, V } from '../../lib/store.js';
import { esc } from '../../lib/dom.js';
import { logError } from '../../lib/logger.js';
import { render } from '../../app/runtime.js';
import { phead, toast } from '../../components/ui/ui.js';
import { when } from '../../components/ui/admin.js';
import { attemptAsync } from '../../components/ui/service-call.js';
import { ic } from '../../components/icons/icons.js';
import { ownerMetrics, bucketByDay } from './analytics.service.js';
import { INVITATION_TTL_DAYS, invitationState } from '../beta-access/beta-access.service.js';
import {
  remoteCreateInvitation,
  remoteInvitations,
  remoteOwnerMetrics,
  remoteProfilesOverview,
  remoteRevokeInvitation,
} from '../beta-access/supabase-beta.service.js';
// Circular at module level only; used inside functions after both modules have loaded.
import { renderMetrics, invitationLink } from './owner-control-center.view.js';

/** Load everything the page shows. Errors become an error state with a reference, never zeros. */
/** Data older than this reloads when the page is opened again. */
const STALE_MS = 30_000;

function load() {
  V.ownerData = { status: 'loading', at: Date.now() };
  Promise.all([remoteOwnerMetrics(), remoteProfilesOverview(), remoteInvitations()])
    .then(
      ([values, people, invitations]) =>
        (V.ownerData = { status: 'ready', at: Date.now(), values, people, invitations }),
    )
    .catch((e) => (V.ownerData = { status: 'error', ref: logError(e, { view: 'owner', action: 'owner.load' }) }))
    .finally(() => V.view === 'owner' && render());
}

function metrics(d) {
  // Labels and definitions come from the shared metric list; every value comes from the database.
  const shape = ownerMetrics(S.user);
  const data = {
    groups: shape.groups.map((g) => ({
      ...g,
      metrics: g.metrics.map((m) => ({ ...m, value: Number(d.values[m.key] ?? 0) })),
    })),
  };
  return renderMetrics(data, bucketByDay(d.people.map((p) => p.joined)));
}

const stateTag = (st) =>
  `<span class="tag ${st === 'Accepted' ? '' : st === 'Pending' ? 'gold' : 'danger'}">${esc(st)}</span>`;

function invitationRow(inv) {
  const st = invitationState(inv);
  return `<div class="qitem" data-invitation="${esc(inv.id)}"><div class="row between"><span>${inv.email ? esc(inv.email) : '<span class="muted">No email recorded</span>'}${inv.note ? ` <span class="small muted">· ${esc(inv.note)}</span>` : ''}</span>${stateTag(st)}</div>
  <p class="small muted" style="margin:4px 0">Created ${when(inv.createdAt)} · ${st === 'Accepted' ? `Used ${when(inv.acceptedAt)}` : st === 'Revoked' ? `Revoked ${when(inv.revokedAt)}` : `Expires ${when(inv.expiresAt)}`}</p>
  ${st === 'Pending' ? `<button class="btn sm danger" data-act="ownerRevoke" data-arg="${esc(inv.id)}">Revoke</button>` : ''}</div>`;
}

function beta(d) {
  const all = d.invitations;
  const pending = all.filter((i) => invitationState(i) === 'Pending');
  const accepted = all.filter((i) => invitationState(i) === 'Accepted');
  const other = all.filter((i) => !['Pending', 'Accepted'].includes(invitationState(i)));
  const testers = d.people.filter((p) => p.betaTester);
  const list = (items, empty) =>
    items.length ? items.map((i) => invitationRow(i)).join('') : `<p class="small muted" style="margin:0">${empty}</p>`;
  const fresh = V.newInvite
    ? `<div class="result ok" role="status"><p style="margin:0 0 8px"><b>Invitation created.</b> Copy this link now and send it to your tester. For security it is shown only once.</p>
   <div class="row"><label class="sr" for="new-invite-link">Invitation link</label><input class="input" id="new-invite-link" readonly value="${esc(V.newInvite)}" style="flex:1"><button class="btn sm" data-act="ownerCopyInvite">Copy link</button></div></div>`
    : '';
  return `<h2 id="beta">Beta Access Management</h2>
  <div class="card"><h3>Invite a tester</h3>
   <form data-form="ownerCreateInvite" novalidate><div class="grid2" style="gap:0 12px">
    <div class="field"><label for="inv-email">Tester’s email (optional, for your records)</label><input class="input" id="inv-email" type="email" autocomplete="off"><div class="err" data-for="inv-email"></div></div>
    <div class="field"><label for="inv-note">Note (optional)</label><input class="input" id="inv-note" maxlength="120"><div class="err" data-for="inv-note"></div></div></div>
    <button class="btn primary" type="submit" id="inv-btn">${ic('plus')}Create invitation</button>
    <p class="small muted" style="margin:8px 0 0">Each invitation is a single-use link that expires after ${INVITATION_TTL_DAYS} days. Testers get ordinary Member permissions. Registration rules are set in Feature Management.</p>
   </form>${fresh}</div>
  <h3>Pending invitations (${pending.length})</h3>${list(pending, 'No pending invitations.')}
  <h3>Accepted invitations (${accepted.length})</h3>${list(accepted, 'No invitations have been used yet.')}
  ${other.length ? `<details class="faq"><summary>Expired and revoked (${other.length})</summary><div>${other.map((i) => invitationRow(i)).join('')}</div></details>` : ''}
  <h3>Beta testers (${testers.length})</h3>${
    testers.length
      ? `<div class="scroll"><table class="stack issues"><thead><tr><th>Tester</th><th>Joined</th></tr></thead><tbody>${testers
          .map(
            (a) =>
              `<tr><td><b>${esc(`${a.first} ${a.last}`)}</b><br><span class="tiny muted">@${esc(a.username)}</span></td><td>${when(a.joined)}</td></tr>`,
          )
          .join('')}</tbody></table></div>`
      : '<p class="small muted">No testers have joined yet.</p>'
  }`;
}

export function remoteOwnerControlCenter() {
  if (!V.ownerData || (V.ownerData.status !== 'loading' && Date.now() - V.ownerData.at > STALE_MS)) load();
  const d = V.ownerData;
  const head = `${phead('Owner Control Center')}<div class="sect stack"><div class="row between"><span class="tag">Beta database</span><button class="btn sm" data-act="ownerRefresh">Refresh</button></div>`;
  if (!d || d.status === 'loading') return `${head}<p class="small muted" role="status">Loading…</p></div>`;
  if (d.status === 'error')
    return `${head}<div class="card"><p class="result no" role="alert" style="margin:0">Statistics are unavailable right now. Reference: ${esc(d.ref)}</p><button class="btn sm" data-act="ownerRefresh" style="margin-top:10px">Try again</button></div></div>`;
  return `${head}${metrics(d)}${beta(d)}<p class="note">Still to come in the Owner Control Center: User Management, Staff Management, Emergency Controls and Maintenance Mode.</p></div>`;
}

export const actions = {
  ownerRefresh: () => {
    V.ownerData = null;
    V.newInvite = null;
    render();
  },
  ownerCopyInvite: async () => {
    const input = /** @type {HTMLInputElement|null} */ (document.getElementById('new-invite-link'));
    if (!input) return;
    try {
      await navigator.clipboard.writeText(input.value);
      toast('Invitation link copied');
    } catch {
      input.select();
      toast('Press Ctrl+C (or Cmd+C) to copy the selected link');
    }
  },
  ownerRevoke: async (id) => {
    if ((await attemptAsync(() => remoteRevokeInvitation(id))).ok) {
      toast('Invitation revoked');
      V.ownerData = null;
      render();
    }
  },
};

export const forms = {
  async ownerCreateInvite() {
    const email = /** @type {HTMLInputElement} */ (document.getElementById('inv-email')).value;
    const note = /** @type {HTMLInputElement} */ (document.getElementById('inv-note')).value;
    const r = await attemptAsync(() => remoteCreateInvitation({ email, note }), {
      email: 'inv-email',
      note: 'inv-note',
    });
    if (!r.ok) return;
    V.newInvite = invitationLink(r.value);
    V.ownerData = null; // reload the lists; the new link stays visible
    render();
  },
};
