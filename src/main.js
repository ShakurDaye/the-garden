// Entry point: wires the router, event handlers, global error logging and URL hash routing.
import { S, V, load, fresh, replaceState, KEY } from './lib/store.js';
import { setRenderer, render, parseHash, syncHash } from './app/runtime.js';
import { renderApp } from './app/router.js';
import { installEventHandlers } from './app/events.js';
import { favURL } from './components/branding/logos.js';
import { ic } from './components/icons/icons.js';
import { isDark } from './lib/theme.js';
import { logError } from './lib/logger.js';
import { STANDALONE_VIEWS } from './config/routes.js';
import { migrateLegacyUserData } from './lib/user-data.js';
import { submitIssue, listMyIssues, getMyIssue } from './features/issue-reporting/issue-reporting.service.js';
import { listIssues } from './features/issue-management/issue-management.service.js';

setRenderer(renderApp);
installEventHandlers();

// Application error logging runs regardless of which features are switched on.
addEventListener('error', (e) =>
  logError(e.error || e.message, { view: V.view, action: 'window.error', user: S.user?.username }),
);
addEventListener('unhandledrejection', (e) =>
  logError(e.reason, { view: V.view, action: 'unhandledrejection', user: S.user?.username }),
);

{
  const l = document.createElement('link');
  l.rel = 'icon';
  l.href = favURL;
  document.head.appendChild(l);
}

/** Open the view named in the URL hash, if any (the route guard decides access). */
function applyHash() {
  const target = parseHash(location.hash);
  if (!target) return false;
  V.view = target.view;
  V.arg = target.arg;
  return true;
}

function start(d) {
  replaceState(load() || fresh());
  try {
    if (!S.user) {
      const su = sessionStorage.getItem(KEY + '-u');
      if (su) S.user = JSON.parse(su);
    }
    const pj = sessionStorage.getItem(KEY + '-pj');
    if (pj) V.pending = pj;
  } catch {
    /* storage unavailable: start fresh */
  }
  // Older versions kept personal data once per browser; move it to its account (audit C-1).
  migrateLegacyUserData();
  if (d && d.V) Object.assign(V, d.V, { modal: null, menu: null, drawer: false });
  if (S.theme) document.documentElement.dataset.theme = S.theme;
  applyHash();
  // Signed-in members skip the journey selection and sign-in screens.
  if (S.user && STANDALONE_VIEWS.includes(V.view)) V.view = 'home';
  render();
  syncHash();
}

addEventListener('hashchange', () => {
  if (location.hash.slice(1) === V.hashFromApp) return;
  V.hashFromApp = null;
  if (applyHash()) {
    V.modal = null;
    render();
    scrollTo(0, 0);
  }
});

new MutationObserver(() => {
  const d = isDark();
  document.querySelectorAll('[data-act=theme]').forEach((x) => {
    x.innerHTML = ic(d ? 'sun' : 'moon');
    x.setAttribute('aria-label', `Switch to ${d ? 'light' : 'dark'} mode`);
    x.title = x.getAttribute('aria-label');
  });
  document.querySelectorAll('[data-act=themeToggle]').forEach((x) => (x.checked = d));
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

/**
 * Preview-only console API that calls the same services the screens use, as the signed-in
 * account. It shows that checks live in the services, not the buttons: with Issue Reporting
 * off, gardenPreviewApi.submitIssue({...}) is refused. Not present in production.
 */
window.gardenPreviewApi = Object.freeze({
  submitIssue: (input) => submitIssue(S.user, input),
  listMyIssues: () => listMyIssues(S.user),
  getMyIssue: (id) => getMyIssue(S.user, id),
  listAllIssues: () => listIssues(S.user),
});

window.claude?.hot?.snapshot?.(() => ({
  V: { view: V.view, arg: V.arg, filter: V.filter, guest: V.guest, pending: V.pending, ptab: V.ptab },
}));
if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data ?? {});
