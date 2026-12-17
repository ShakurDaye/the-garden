import { closeModal, go, render } from './runtime.js';
import { esc } from '../lib/dom.js';
import { me } from '../lib/session.js';
import { V } from '../lib/store.js';
import { isDark, setTheme } from '../lib/theme.js';

export const actions = {
  go: (a, el) => {
    if (a === 'profile') {
      V.ptab = 'seeds';
      return go('profile', me());
    }
    V.modal = null;
    if (a === 'login' || a === 'register' || a === 'landing') {
      V.drawer = false;
    }
    if (a === 'feature-management') V.fmIssue = el?.dataset.arg2 || null;
    go(a, a === 'feature-management' ? null : el?.dataset.arg2 || null);
  },
  back: () => {
    const prev = V.hist?.pop();
    go(prev?.[0] || 'feed', prev?.[1] || null);
  },
  theme: () => {
    setTheme(isDark() ? 'light' : 'dark');
    render();
  },
  closeModal: () => closeModal(),
};
export const modals = {
  confirm: (m) => {
    let b;
    b = `<h2 id="mt">${esc(m.title)}</h2><p>${esc(m.text)}</p><div class="row"><button class="btn ${m.danger ? 'danger' : 'primary'}" data-act="${m.act}" data-arg="${esc(m.arg || '')}">${esc(m.ok)}</button><button class="btn ghost" data-act="closeModal">Cancel</button></div>`;
    return b;
  },
};
