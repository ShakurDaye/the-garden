import { mine } from '../lib/user-data.js';
// Global event delegation: clicks, forms, inputs and changes are routed to the handlers
// registered by each feature (see registry.js). Handler failures are logged, never silent.
import { ACTIONS, FORMS, CHANGES, INPUTS, KEYDOWNS } from './registry.js';
import { S, V, persist } from '../lib/store.js';
import { byId } from '../lib/dom.js';
import { render, closeModal, pushHist } from './runtime.js';
import { count, setErr, toast } from '../components/ui/ui.js';
import { CONFIG } from '../config/branding.js';
import { journeyName } from '../lib/session.js';
import { cimg, imgPrev } from '../features/seeds/composer.view.js';
import { explore } from '../features/garden-feed/feed.view.js';
import { prayer } from '../features/prayer-closet/prayer-closet.view.js';
import { recordAudit } from '../lib/audit.js';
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
    if (t.id === 'rg-pw') {
      const p = t.value,
        r = { len: p.length >= 8, up: /[A-Z]/.test(p), low: /[a-z]/.test(p), num: /\d/.test(p) };
      document.querySelectorAll('#pwreq li').forEach((li) => li.classList.toggle('ok', r[li.dataset.r]));
    }
    if (t.classList.contains('invalid') && t.value) setErr(t.id, '');
    if (t.dataset.search) {
      V.q = t.value;
      const tmp = document.createElement('div');
      tmp.innerHTML = explore();
      byId('exres').replaceWith(tmp.querySelector('#exres'));
    }
    if (t.dataset.closetq) {
      V.closetQ = t.value;
      const tmp = document.createElement('div');
      tmp.innerHTML = prayer();
      byId('closetlist').replaceWith(tmp.querySelector('#closetlist'));
    }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.change && CHANGES[t.dataset.change]) {
      runSafely(() => CHANGES[t.dataset.change](t, e), 'change:' + t.dataset.change);
      return;
    }
    if (t.dataset.img) {
      const cid = t.dataset.img,
        file = t.files[0];
      setErr(cid + '-img', '');
      if (!file) return;
      if (!/^image\/(png|jpeg|gif|webp)$/.test(file.type)) {
        setErr(cid + '-img', 'Please choose a PNG, JPEG, GIF or WebP image.');
        t.value = '';
        return;
      }
      if (file.size > CONFIG.maxImageMB * 1048576) {
        setErr(cid + '-img', `Images must be ${CONFIG.maxImageMB} MB or smaller.`);
        t.value = '';
        return;
      }
      const r = new FileReader();
      r.onload = () => {
        cimg[cid] = { src: r.result, alt: file.name };
        byId(cid + '-imgprev').innerHTML = imgPrev(cid);
      };
      r.readAsDataURL(file);
    }
    if (t.dataset.goal) {
      const g = mine().goals.find((x) => x.id === t.dataset.goal);
      g.done = t.checked;
      persist();
      render();
    }
    if (t.dataset.pref) {
      const [o, k] = t.dataset.pref.split('.');
      mine()[o][k] = t.type === 'checkbox' ? t.checked : t.value;
      persist();
      toast('Preference saved');
    }
    if (t.dataset.journey) {
      S.user.journey = t.value;
      if (S.accounts[S.user.username]) S.accounts[S.user.username].journey = t.value;
      persist();
      toast(`Journey changed to ${journeyName(t.value)}. Everything else is preserved.`);
      render();
    }
    if (t.dataset.rule) {
      CONFIG.discipline[+t.dataset.rule][1] = t.value;
      S.modLog.push({ ts: Date.now(), msg: `Rule changed: ${CONFIG.discipline[+t.dataset.rule][0]} → ${t.value}` });
      recordAudit(S.user, 'moderation.rule_changed', CONFIG.discipline[+t.dataset.rule][0], { details: t.value });
      persist();
      render();
    }
  });
}
