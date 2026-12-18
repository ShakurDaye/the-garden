/**
 * Renders the current view. Every render passes through the route guard (access rules from
 * config/routes.js) and an error boundary that logs failures with a correlation ID.
 */
import { S, V } from '../lib/store.js';
import { byId } from '../lib/dom.js';
import { checkRoute } from '../lib/route-guard.js';
import { logError } from '../lib/logger.js';
import { STANDALONE_VIEWS } from '../config/routes.js';
import { VIEWS, MODALS } from './registry.js';
import { syncHash } from './runtime.js';
import { shell } from '../components/layout/shell.js';
import { themeBtn, count } from '../components/ui/ui.js';
import { blockedPage, errorPage } from '../components/ui/admin.js';
import { markSVG, wordmark } from '../components/branding/logos.js';
import { ic } from '../components/icons/icons.js';

function viewHtml() {
  const guard = checkRoute(V.view, { user: S.user });
  if (!guard.ok && guard.kind === 'signin') {
    // Signed-out visitors opening a member page go to Log in, and return there afterwards.
    V.afterLogin = { view: V.view, arg: V.arg };
    V.view = 'login';
    V.arg = null;
    syncHash();
  }
  const v = V.view;
  if (STANDALONE_VIEWS.includes(v)) return VIEWS[v]();
  if (!S.user) {
    // Public pages for signed-out visitors get a simple header instead of the app shell.
    return `<div class="lp-top" style="max-width:980px"><a class="hlogo" href="#" data-act="go" data-arg="landing">${markSVG()}${wordmark()}</a>${themeBtn()}</div>${VIEWS[v]()}`;
  }
  return shell(guard.ok ? VIEWS[v]() : blockedPage(guard));
}

function modalHtml() {
  const m = V.modal;
  const body = m && MODALS[m.type] ? MODALS[m.type](m) : '';
  if (!body) return '';
  return `<div class="mback" data-act="closeModal"><div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mt" data-stop="1"><button class="iconbtn x" data-act="closeModal" aria-label="Close">${ic('x')}</button>${body}</div></div>`;
}

export function renderApp() {
  // Keep what the person has typed (except secrets) across re-renders.
  const keep = {};
  document.querySelectorAll('#app [id],#modal-root [id]').forEach((e) => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && !['file', 'password', 'radio', 'checkbox'].includes(e.type))
      keep[e.id] = e.value;
  });
  const focusedId = document.activeElement?.id;
  const app = byId('app');
  try {
    app.innerHTML = viewHtml();
  } catch (err) {
    const ref = logError(err, { view: V.view, user: S.user?.username });
    try {
      app.innerHTML = S.user ? shell(errorPage(ref)) : errorPage(ref);
    } catch {
      app.innerHTML = errorPage(ref);
    }
  }
  try {
    byId('modal-root').innerHTML = modalHtml();
  } catch (err) {
    V.modal = null;
    byId('modal-root').innerHTML = '';
    logError(err, { view: V.view, action: 'modal' });
  }
  for (const id in keep) {
    const e = byId(id);
    if (e && keep[id] && !e.value) e.value = keep[id];
  }
  document.querySelectorAll('[data-count]').forEach((t) => count(t));
  if (focusedId && byId(focusedId) && !V.modal) byId(focusedId).focus({ preventScroll: true });
  if (V.modal && !V.modalFocused) {
    V.modalFocused = 1;
    document
      .querySelector(
        '.mbox textarea,.mbox input:not([type=radio]):not([type=checkbox]),.mbox .opt,.mbox select,.mbox button:not(.x)',
      )
      ?.focus();
  }
  V.pop = null;
}
