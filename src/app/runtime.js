import { S, V } from '../lib/store.js';
import { ROUTES } from '../config/routes.js';

/** Indirection so views can re-render without importing the router (avoids circular imports). */
let renderer = () => {};
export function setRenderer(fn) {
  renderer = fn;
}
export function render() {
  renderer();
}
export function go(view, arg = null) {
  if (V.view !== view && !['landing', 'login', 'register'].includes(V.view)) V.prevView = V.view;
  if (view !== 'report-issue') V.issueSubmitted = null;
  V.view = view;
  V.arg = arg;
  V.helpOpen = null;
  syncHash();
  V.menu = null;
  V.drawer = false;
  if (view !== 'seed') V.replyTo = null;
  render();
  scrollTo(0, 0);
  const h = document.querySelector('#app h1');
  if (h) {
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }
}
/**
 * Every member page needs an account, so this only matters if a session ends while a page is
 * open: the person is sent to Log in and returns to the same page afterwards.
 * @param {string} _what what they were trying to do (kept for callers; not shown)
 */
export function needAccount(_what) {
  if (S.user) return false;
  V.afterLogin = { view: V.view, arg: V.arg };
  V.modal = null;
  go('login');
  return true;
}
export function openModal(m) {
  V.modal = m;
  V.modalFocused = 0;
  V.lastFocus = document.activeElement?.id || null;
  render();
}
export function closeModal() {
  V.modal = null;
  render();
}
export function pushHist() {
  V.hist = V.hist || [];
  V.hist.push([V.view, V.arg]);
  if (V.hist.length > 30) V.hist.shift();
}

/** URL hash for the current view, e.g. #admin-issue--grd-0001. Only plain #name hashes are used. */
export function hashFor(view, arg) {
  const r = ROUTES[view];
  if (!r || view === 'landing') return '';
  return view + (r.hashArg && arg ? '--' + String(arg).toLowerCase() : '');
}
/** Parse a hash back into a view and argument. */
export function parseHash(h) {
  const [view, arg] = String(h || '')
    .replace(/^#/, '')
    .split('--');
  if (!ROUTES[view]) return null;
  return { view, arg: arg && ROUTES[view].hashArg ? arg.toUpperCase() : null };
}
export function syncHash() {
  if (typeof location === 'undefined') return;
  const h = hashFor(V.view, V.arg);
  if (location.hash.slice(1) === h) return;
  V.hashFromApp = h;
  if (h) location.hash = h;
  else if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}
