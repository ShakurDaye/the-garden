// Global event delegation: clicks, forms, inputs and changes are routed to the handlers
// registered by each feature (see registry.js). Handler failures are logged, never silent.
import { ACTIONS, FORMS, CHANGES, INPUTS, KEYDOWNS } from './registry.js';
import { S, V } from '../lib/store.js';
import { render, closeModal, pushHist } from './runtime.js';
import { count, setErr, toast } from '../components/ui/ui.js';
import { logError } from '../lib/logger.js';

/** Run a handler; if it throws (sync or async), log it and tell the person with a reference. */
function runSafely(fn, where) {
  try {
    const r = fn();
    if (r && typeof r.catch === 'function') r.catch((err) => report(err, where));
  } catch (err) {
    report(err, where);
  }
}
function report(err, where) {
  const ref = logError(err, { view: V.view, action: where, user: S.user?.username });
  toast(`Something went wrong. Reference: ${ref}`);
}

export function installEventHandlers() {
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]');
    // A click anywhere outside an open Help & Support menu closes it.
    if (V.helpOpen && !e.target.closest('.help-wrap')) {
      V.helpOpen = null;
      if (!t) {
        render();
        return;
      }
    }
    if (V.menu && !e.target.closest('.menu') && !(t && t.dataset.act === 'menu')) {
      V.menu = null;
      if (!t) {
        render();
        return;
      }
    }
    if (!t) return;
    if ((t.classList.contains('mback') || t.classList.contains('drawer')) && e.target !== t) return;
    if (
      t.tagName === 'A' ||
      t.tagName === 'BUTTON' ||
      t.classList.contains('mback') ||
      t.classList.contains('drawer') ||
      t.classList.contains('quote')
    )
      e.preventDefault();
    if (t.type === 'checkbox' && t.dataset.act === 'themeToggle') {
      ACTIONS.themeToggle(null, t);
      return;
    }
    const f = ACTIONS[t.dataset.act];
    if (f) {
      if (['go', 'lesson', 'openCircle', 'profile'].includes(t.dataset.act) && V.view !== 'landing') pushHist();
      runSafely(() => f(t.dataset.arg, t, e), 'action:' + t.dataset.act);
    }
  });
  document.addEventListener('keydown', (e) => {
    for (const handler of Object.values(KEYDOWNS)) if (handler(e)) return;
    if (e.key === 'Escape') {
      if (V.modal) closeModal();
      else if (V.menu) {
        V.menu = null;
        render();
      } else if (V.drawer) {
        V.drawer = false;
        render();
      }
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('quote')) {
      e.preventDefault();
      ACTIONS.openSeed(e.target.dataset.arg);
    }
    if (e.key === 'Tab' && V.modal) {
      const box = document.querySelector('.mbox');
      if (!box) return;
      const fs = [...box.querySelectorAll('button,a,input,select,textarea,[tabindex="0"]')].filter(
        (x) => !x.disabled && x.offsetParent !== null,
      );
      if (!fs.length) return;
      const a = fs[0],
        z = fs[fs.length - 1];
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      }
    }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-form]');
    if (!f) return;
    e.preventDefault();
    runSafely(() => FORMS[f.dataset.form]?.(f), 'form:' + f.dataset.form);
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.input && INPUTS[t.dataset.input]) {
      runSafely(() => INPUTS[t.dataset.input](t, e), 'input:' + t.dataset.input);
      return;
    }
    if (t.dataset.count) count(t);
    if (t.classList.contains('invalid') && t.value) setErr(t.id, '');
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.change && CHANGES[t.dataset.change]) {
      runSafely(() => CHANGES[t.dataset.change](t, e), 'change:' + t.dataset.change);
      return;
    }
  });
}
