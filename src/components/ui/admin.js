// @ts-check
/** Shared pieces for administrative and access-controlled pages. */
import { S } from '../../lib/store.js';
import { esc } from '../../lib/dom.js';
import { ic } from '../icons/icons.js';
import { ENVIRONMENT_LABELS } from '../../config/environment.js';
import { SUPPORT } from '../../config/support.js';
import { getFlagDefinition } from '../../config/feature-flags.js';
import { phead } from './ui.js';

/** Which environment the preview is running as. Shown on every admin page. */
export const envBadge = () =>
  `<span class="tag ${S.env === 'production' ? 'danger' : 'gold'}" title="The active environment">Environment: ${esc(ENVIRONMENT_LABELS[S.env] || S.env)} (simulated)</span>`;

/** Alternative ways to get help, shown when Issue Reporting is unavailable. */
export function supportAlternatives() {
  return `<div class="card stack" style="margin-top:14px">
  ${S.supportAlt ? `<div><h2 class="h3">Other ways to get help</h2><p class="small" style="margin:0">${esc(S.supportAlt)}</p></div>` : ''}
  <div><h2 class="h3">${ic('lock')} Reporting a security vulnerability</h2><p class="small" style="margin:0">${esc(SUPPORT.securityChannel)}</p></div></div>`;
}

/**
 * Page shown when the route guard refuses a view.
 * @param {{kind:string, message:string, flag?:string}} result
 */
export function blockedPage(result) {
  const def = result.flag ? getFlagDefinition(result.flag) : null;
  const title =
    result.kind === 'forbidden'
      ? 'Not available to your account'
      : result.kind === 'signin'
        ? 'Please log in'
        : 'Feature unavailable';
  const issueFlag = def && def.category === 'Issue Management';
  return `${phead(title, true)}<div class="sect"><div class="empty" style="padding-bottom:10px">${ic(result.kind === 'forbidden' ? 'lock' : 'toggle')}
  <p><b>${esc(result.message)}</b></p>${def ? `<p class="small">${esc(def.name)} is switched off right now. Everything you submitted before is kept safe.</p>` : ''}
  ${result.kind === 'signin' ? '<button class="btn primary" data-act="go" data-arg="login">Log in</button> <button class="btn" data-act="go" data-arg="register">Create an account</button>' : '<button class="btn" data-act="go" data-arg="home">Go to Home</button>'}</div>
  ${issueFlag ? supportAlternatives() : ''}</div>`;
}

/** Friendly error page with a correlation ID the member can quote. */
export const errorPage = (/** @type {string} */ id) =>
  `${phead('Something went wrong', true)}<div class="sect"><div class="empty">${ic('flag')}<p><b>Sorry, this page hit a problem.</b></p><p class="small">Reference: <code>${esc(id)}</code>. Our team can use this to find what happened.</p><button class="btn" data-act="go" data-arg="home">Go to Home</button></div></div>`;

/** Inline note that a page is a simulation. */
export const simNote = (/** @type {string} */ text) => `<p class="sim">${esc(text)}</p>`;

/** Format a timestamp for staff tables. */
export const when = (/** @type {number|null} */ ts) =>
  ts
    ? new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : '—';
