import { attempt } from '../../components/ui/service-call.js';
// Feature Management: view and change feature flags per environment, with reasons, issue links,
// targeting, rollout, dependency status, history and rollback. Changes go through the
// central flag service, which enforces permissions and writes the audit log.
import { S, V, persist } from '../../lib/store.js';
import { esc } from '../../lib/dom.js';
import { can, isOwner, setStaffGrant } from '../../lib/auth/permissions.js';
import {
  canManageFlags,
  evaluateFlag,
  flagConfig,
  changeFlag,
  rollbackFlag,
  setEmergencyOverride,
  describeChange,
  targetLabel,
} from '../../lib/feature-flags.js';
import { recordAudit } from '../../lib/audit.js';
import { logError } from '../../lib/logger.js';
import { render, openModal, closeModal } from '../../app/runtime.js';
import { phead, toast, setErr } from '../../components/ui/ui.js';
import { envBadge, when, simNote } from '../../components/ui/admin.js';
import { ic } from '../../components/icons/icons.js';
import { FLAG_DEFINITIONS, getFlagDefinition } from '../../config/feature-flags.js';
import { ENVIRONMENTS, ENVIRONMENT_LABELS } from '../../config/environment.js';
import { GRANTABLE, ROLES } from '../../config/permissions.js';
import { SUPPORT } from '../../config/support.js';

/** The individually grantable permission this page manages (see GRANTABLE in config/permissions.js). */
const PRODUCTION_FLAGS = GRANTABLE.developer[0];

const editingEnv = () => V.fmEnv || S.env;

function flagCard(def, env, manage) {
  const cfg = flagConfig(def.key, env);
  const ev = evaluateFlag(def.key, { env });
  const override = S.flagOverrides?.[def.key] === 'off';
  const history = (S.flagHistory || [])
    .filter((h) => h.key === def.key && h.env === env)
    .slice()
    .reverse();
  return `<article class="card flag" id="flag-${def.key}" aria-labelledby="fl-${def.key}">
  <div class="row between" style="align-items:flex-start"><div style="flex:1"><h3 id="fl-${def.key}" style="margin:0">${esc(def.name)}</h3><code class="tiny">${def.key}</code></div>
   <label class="toggle" style="padding:0" title="${manage ? '' : 'You can view but not change flags'}"><span class="sr">${esc(def.name)} in ${ENVIRONMENT_LABELS[env]}</span><span class="small" aria-hidden="true">${cfg.enabled ? 'On' : 'Off'}</span><input type="checkbox" ${cfg.enabled ? 'checked' : ''} ${manage && (def.implemented || cfg.enabled) ? '' : 'disabled'} data-change="flagToggle" data-flagtoggle="${def.key}" aria-label="${esc(def.name)}: ${cfg.enabled ? 'on' : 'off'} in ${ENVIRONMENT_LABELS[env]}"></label></div>
  <p class="small" style="margin:8px 0">${esc(def.description)}</p>
  ${def.note ? `<p class="tiny muted" style="margin:0 0 8px">${esc(def.note)}</p>` : ''}
  <div class="chipset">
   <span class="tag ${def.implemented ? '' : 'warn'}">${def.implemented ? 'Implemented' : 'Not implemented'}</span>
   <span class="tag ${ev.enabled ? '' : 'danger'}" title="Effective result for your account in ${ENVIRONMENT_LABELS[env]}">${ev.enabled ? 'Effective: on' : `Effective: off · ${esc(ev.reason)}`}</span>
   ${override ? '<span class="tag danger">Emergency override</span>' : ''}
   <span class="tag gold">${esc(targetLabel(cfg.targeting))} · ${cfg.rollout}%</span>
  </div>
  ${def.dependsOn.length ? `<p class="tiny" style="margin:8px 0 0">Depends on: ${def.dependsOn.map((d) => `${esc(getFlagDefinition(d).name)} (${evaluateFlag(d, { env }).enabled ? 'on' : 'off'})`).join(', ')}</p>` : ''}
  <p class="tiny muted" style="margin:6px 0 0">Last modified: ${cfg.updatedAt ? `${when(cfg.updatedAt)} by @${esc(cfg.updatedBy)} · “${esc(cfg.reason)}”${cfg.issueId ? ` · <a href="#" data-act="go" data-arg="admin-issue" data-arg2="${esc(cfg.issueId)}">${esc(cfg.issueId)}</a>` : ''}` : 'never (default)'}</p>
  <div class="row" style="margin-top:10px">
   ${manage ? `<button class="btn sm" data-act="fmTargeting" data-arg="${def.key}" ${def.implemented ? '' : 'disabled'}>Targeting and rollout</button>` : ''}
   ${isOwner(S.user) ? `<button class="btn sm ghost danger" data-act="fmEmergency" data-arg="${def.key}">${override ? 'Clear emergency override' : 'Emergency off'}</button>` : ''}
  </div>
  <details class="fhist"><summary class="small">Change history (${history.length})</summary>${history.length ? `<ul>${history.map((h) => `<li><b>${esc(h.id)}</b> ${when(h.at)} · @${esc(h.by)} · ${esc(describeChange(h.before, h.after))}<br><span class="tiny muted">“${esc(h.reason)}”${h.issueId ? ` · ${esc(h.issueId)}` : ''}</span>${manage ? ` <button class="btn sm ghost" data-act="fmRollback" data-arg="${h.id}">Roll back</button>` : ''}</li>`).join('')}</ul>` : '<p class="tiny muted">No changes in this environment.</p>'}</details>
  </article>`;
}

export function featureManagement() {
  const env = editingEnv();
  const manage = canManageFlags(S.user, env);
  const developers = Object.values(S.accounts || {}).filter((a) => a.role === 'developer');
  const categories = [...new Set(FLAG_DEFINITIONS.map((f) => f.category))];
  const recent = (S.flagHistory || []).slice(-8).reverse();
  return `${phead('Feature Management')}<div class="sect stack">
  <div class="row between">${envBadge()}${simNote('Simulated: flags are stored in this browser. In production they are enforced on the server.')}</div>
  ${manage ? '' : `<p class="result hold" style="margin:0">${can(S.user, 'features.manage') ? `You can change flags in Development, QA and Staging. ${esc(ENVIRONMENT_LABELS[env])} changes need the Owner, or the Owner's authorization for your account.` : 'You can view flags but not change them.'}</p>`}
  <div class="card"><div class="grid2" style="gap:0 12px;align-items:end">
   <div class="field" style="margin:0"><label for="fm-env">Environment to configure</label><select class="input" id="fm-env" data-change="fmEnv">${ENVIRONMENTS.map((e) => `<option value="${e}" ${e === env ? 'selected' : ''}>${ENVIRONMENT_LABELS[e]}${e === S.env ? ' (active)' : ''}</option>`).join('')}</select></div>
   ${isOwner(S.user) && env !== S.env ? `<button class="btn" data-act="fmActivate" data-arg="${env}">Run the preview as ${ENVIRONMENT_LABELS[env]}</button>` : '<p class="tiny muted" style="margin:0">Each environment keeps its own flag settings.</p>'}
  </div></div>
  ${V.fmIssue ? `<p class="result ok" style="margin:0">Changes you make now will be linked to issue <b>${esc(V.fmIssue)}</b>. <a href="#" data-act="fmClearIssue">Stop linking</a></p>` : ''}
  ${categories
    .map(
      (c) =>
        `<h2>${esc(c)}</h2>${FLAG_DEFINITIONS.filter((f) => f.category === c)
          .map((d) => flagCard(d, env, manage))
          .join('')}`,
    )
    .join('')}
  <div class="card"><h2>Issue reporting settings</h2>
   <div class="field"><label for="fm-alt">Alternative support method (shown when reporting is off)</label><input class="input" id="fm-alt" value="${esc(S.supportAlt || '')}" ${manage ? '' : 'disabled'}></div>
   ${manage ? '<button class="btn sm" data-act="fmSaveAlt">Save</button>' : ''}
   <p class="small" style="margin:12px 0 0"><b>${ic('lock')} Security vulnerability channel</b> (protected, always on): ${esc(SUPPORT.securityChannel)}</p></div>
  <div class="card"><h2>Who can change feature flags</h2><p class="small">Only the Owner and Developers can open this page. The Owner can change every environment. Developers can change Development, QA and Staging, and Production only when the Owner authorizes them below.</p>
   ${
     developers
       .map((a) => {
         const on = (S.grants?.[a.username] || []).includes(PRODUCTION_FLAGS);
         return `<label class="toggle"><span><b>${esc(a.first)} ${esc(a.last)}</b> <span class="small muted">@${esc(a.username)} · ${ROLES.developer.label} · may change Production</span></span><input type="checkbox" ${on ? 'checked' : ''} ${isOwner(S.user) ? '' : 'disabled'} data-change="fmGrant" data-user="${esc(a.username)}" aria-label="Allow ${esc(a.first)} to change Production feature flags"></label>`;
       })
       .join('') || '<p class="small muted">No developers.</p>'
   }</div>
  <div class="card"><h2>Recent changes, all environments</h2>${recent.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Change</th><th>Flag</th><th>Environment</th><th>What</th><th>By</th><th>Reason</th><th>Issue</th></tr></thead><tbody>${recent.map((h) => `<tr><td>${esc(h.id)}<br><span class="tiny muted">${when(h.at)}</span></td><td>${esc(getFlagDefinition(h.key)?.name || h.key)}</td><td>${ENVIRONMENT_LABELS[h.env]}</td><td>${esc(describeChange(h.before, h.after))}</td><td>@${esc(h.by)}</td><td>${esc(h.reason)}</td><td>${esc(h.issueId || '—')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small muted" style="margin:0">No flag changes yet.</p>'}<p class="tiny muted">Every change is also in the <a href="#" data-act="go" data-arg="audit-logs">audit log</a>.</p></div>
  </div>`;
}

/** Modal for any flag change: reason (required) and optional issue link. */
export const modals = {
  flagChange: (m) => {
    const def = getFlagDefinition(m.key);
    const issues = (S.issues || []).slice().sort((a, b) => b.createdAt - a.createdAt);
    const t = m.patch.targeting;
    return `<h2 id="mt">${esc(m.title)}</h2><p class="small">${esc(def.name)} · <b>${ENVIRONMENT_LABELS[m.env]}</b>${m.summary ? ` · ${esc(m.summary)}` : ''}</p>
    <form data-form="flagChange" novalidate>
     ${
       m.kind === 'targeting'
         ? `<div class="field"><label for="fc-rollout">Rollout percentage</label><input class="input" id="fc-rollout" type="number" min="0" max="100" step="1" value="${m.patch.rollout}"><div class="err" data-for="fc-rollout"></div></div>
     <div class="field"><label for="fc-mode">Who gets it</label><select class="input" id="fc-mode"><option value="all" ${t.mode === 'all' ? 'selected' : ''}>Everyone</option><option value="roles" ${t.mode === 'roles' ? 'selected' : ''}>Selected roles</option><option value="users" ${t.mode === 'users' ? 'selected' : ''}>Selected users</option></select></div>
     <fieldset class="field" style="border:0;padding:0"><legend class="small" style="font-weight:600">Roles (when “Selected roles”)</legend><div class="chipset">${Object.entries(
       ROLES,
     )
       .map(
         ([k, r]) =>
           `<label class="check"><input type="checkbox" name="fc-role" value="${k}" ${t.roles.includes(k) ? 'checked' : ''}>${r.label}</label>`,
       )
       .join('')}</div></fieldset>
     <div class="field"><label for="fc-users">Usernames (when “Selected users”, comma-separated)</label><input class="input" id="fc-users" value="${esc(t.users.join(', '))}"></div>`
         : ''
     }
     <div class="field"><label for="fc-reason">Reason for this change</label><textarea class="input" id="fc-reason" placeholder="e.g. Investigating a defect in attachments">${esc(m.reason || '')}</textarea><div class="err" data-for="fc-reason"></div></div>
     <div class="field"><label for="fc-issue">Related issue (optional)</label><select class="input" id="fc-issue"><option value="">None</option>${issues.map((i) => `<option value="${i.id}" ${i.id === (m.issueId || V.fmIssue) ? 'selected' : ''}>${i.id} · ${esc(i.title.slice(0, 60))}</option>`).join('')}</select><div class="err" data-for="fc-issue"></div></div>
     <div class="err" data-for="fc-form"></div>
     <div class="row"><button class="btn primary" type="submit">${esc(m.ok)}</button><button class="btn ghost" type="button" data-act="closeModal">Cancel</button></div>
    </form>`;
  },
  flagEmergency: (
    m,
  ) => `<h2 id="mt">${m.on ? 'Emergency off' : 'Clear emergency override'}</h2><p class="small">${m.on ? `Switches <b>${esc(getFlagDefinition(m.key).name)}</b> off in every environment immediately, whatever its settings say.` : 'Returns the flag to its normal per-environment settings.'}</p>
    <form data-form="flagEmergency" novalidate><div class="field"><label for="fe-reason">Reason</label><textarea class="input" id="fe-reason"></textarea><div class="err" data-for="fe-reason"></div></div><button class="btn ${m.on ? 'danger' : 'primary'}" type="submit">${m.on ? 'Switch off everywhere' : 'Clear override'}</button></form>`,
  flagRollback: (
    m,
  ) => `<h2 id="mt">Roll back ${esc(m.id)}?</h2><p class="small">Restores the settings from before this change. The rollback is recorded as a new change.</p>
    <form data-form="flagRollback" novalidate><div class="field"><label for="fr-reason">Reason</label><textarea class="input" id="fr-reason"></textarea><div class="err" data-for="fr-reason"></div></div><button class="btn primary" type="submit">Roll back</button></form>`,
};

function handle(e, map) {
  if (e.code === 'validation') for (const [k, msg] of Object.entries(e.fields)) setErr(map[k] || 'fc-form', msg);
  else if (['forbidden', 'unauthenticated', 'not_found'].includes(e.code)) {
    closeModal();
    toast(e.message);
  } else {
    setErr(
      'fc-form',
      `Something went wrong. Reference: ${logError(e, { view: 'feature-management', user: S.user?.username })}`,
    );
  }
}

export const actions = {
  fmTargeting: (key) => {
    const cfg = flagConfig(key, editingEnv());
    openModal({
      type: 'flagChange',
      kind: 'targeting',
      key,
      env: editingEnv(),
      title: 'Targeting and rollout',
      ok: 'Save changes',
      patch: { rollout: cfg.rollout, targeting: { ...cfg.targeting } },
    });
  },
  fmEmergency: (key) => openModal({ type: 'flagEmergency', key, on: S.flagOverrides?.[key] !== 'off' }),
  fmRollback: (id) => openModal({ type: 'flagRollback', id }),
  fmActivate: (env) => {
    const before = S.env;
    S.env = env;
    recordAudit(S.user, 'environment.switched', 'preview', { details: `${before} → ${env}`, env });
    persist();
    toast(`The preview now runs as ${ENVIRONMENT_LABELS[env]}`);
    render();
  },
  fmClearIssue: () => {
    V.fmIssue = null;
    render();
  },
  fmSaveAlt: () => {
    if (!can(S.user, 'features.manage')) return toast('You do not have permission to do that.');
    S.supportAlt = document.getElementById('fm-alt').value.trim();
    recordAudit(S.user, 'support.alternative_updated', 'website_issue_reporting', {
      details: S.supportAlt || '(removed)',
    });
    persist();
    toast('Saved');
  },
};

export const changes = {
  fmEnv: (el) => {
    V.fmEnv = el.value;
    render();
  },
  /** The switch only opens the confirmation; nothing changes until a reason is given. */
  flagToggle: (el) => {
    const key = el.dataset.flagtoggle;
    const next = el.checked;
    el.checked = !next;
    openModal({
      type: 'flagChange',
      kind: 'toggle',
      key,
      env: editingEnv(),
      title: `Turn ${next ? 'on' : 'off'} ${getFlagDefinition(key).name}?`,
      ok: next ? 'Turn on' : 'Turn off',
      summary: next ? 'Off → On' : 'On → Off',
      patch: { enabled: next },
    });
  },
  fmGrant: (el) => {
    const target = S.accounts?.[el.dataset.user];
    const ok = attempt(() => setStaffGrant(S.user, target, PRODUCTION_FLAGS, el.checked)).ok;
    if (!ok) {
      el.checked = !el.checked;
      return;
    }
    recordAudit(S.user, el.checked ? 'staff.permission_granted' : 'staff.permission_revoked', target.username, {
      details: PRODUCTION_FLAGS,
    });
    persist();
    toast(
      el.checked
        ? `@${target.username} can now change Production flags`
        : `@${target.username} can no longer change Production flags`,
    );
  },
};

export const forms = {
  flagChange() {
    const m = V.modal;
    const patch = { ...m.patch };
    if (m.kind === 'targeting') {
      patch.rollout = Number(document.getElementById('fc-rollout').value);
      patch.targeting = {
        mode: document.getElementById('fc-mode').value,
        roles: [...document.querySelectorAll('[name=fc-role]:checked')].map((x) => x.value),
        users: document
          .getElementById('fc-users')
          .value.split(',')
          .map((x) => x.trim())
          .filter(Boolean),
      };
    }
    try {
      changeFlag(S.user, {
        key: m.key,
        env: m.env,
        patch,
        reason: document.getElementById('fc-reason').value,
        issueId: document.getElementById('fc-issue').value || null,
      });
      closeModal();
      toast(`${getFlagDefinition(m.key).name} updated in ${ENVIRONMENT_LABELS[m.env]}`);
    } catch (e) {
      handle(e, { reason: 'fc-reason', issueId: 'fc-issue', rollout: 'fc-rollout', enabled: 'fc-form' });
    }
  },
  flagEmergency() {
    const m = V.modal;
    try {
      setEmergencyOverride(S.user, m.key, m.on, document.getElementById('fe-reason').value);
      closeModal();
      toast(m.on ? 'Emergency override on' : 'Override cleared');
    } catch (e) {
      handle(e, { reason: 'fe-reason' });
    }
  },
  flagRollback() {
    try {
      rollbackFlag(S.user, V.modal.id, document.getElementById('fr-reason').value);
      closeModal();
      toast('Rolled back');
    } catch (e) {
      handle(e, { reason: 'fr-reason' });
    }
  },
};
