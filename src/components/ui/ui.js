import { ic } from '../icons/icons.js';
import { CONFIG } from '../../config/branding.js';
import { byId, esc } from '../../lib/dom.js';
import { initials, profile } from '../../lib/session.js';
import { isDark } from '../../lib/theme.js';

let tt;
export function toast(m) {
  const t = byId('toast');
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('show'), 2600);
}
export const avatar = (u, cls = '') => {
  const p = profile(u);
  return `<button class="avatar ${cls}" style="background:${p.color}" data-act="profile" data-arg="${esc(u)}" aria-label="View ${esc(p.name)}'s profile">${esc(initials(p.name))}</button>`;
};
export function themeBtn() {
  const d = isDark();
  return `<button class="iconbtn" data-act="theme" aria-label="Switch to ${d ? 'light' : 'dark'} mode" title="Switch to ${d ? 'light' : 'dark'} mode">${ic(d ? 'sun' : 'moon')}</button>`;
}
/** @param {string} [onInput] optional named input handler, e.g. the strength checklist */
export function pwField(id, label, ac, onInput) {
  return `<div class="field"><label for="${id}">${label}</label><div class="pwwrap"><input class="input" id="${id}" type="password" autocomplete="${ac}" data-nokeep="1"${onInput ? ` data-input="${onInput}"` : ''}><button type="button" data-act="pwToggle" data-arg="${id}" aria-label="Show password" aria-controls="${id}">Show</button></div><div class="err" data-for="${id}"></div></div>`;
}
export const phead = (t, back) =>
  `<div class="phead">${back ? `<button class="iconbtn" data-act="back" aria-label="Back">${ic('back')}</button>` : ''}<h1>${t}</h1></div>`;
/**
 * The one empty-state pattern used across the app: icon, heading, short description and an
 * optional action. Shown when a list genuinely has no records, never filled with sample content.
 * @param {string} icon name from ICON @param {string} heading @param {string} description @param {string} [action] trusted HTML
 */
export const emptyState = (icon, heading, description, action = '') =>
  `<div class="empty-state" role="status">${ic(icon)}<h2>${esc(heading)}</h2><p>${esc(description)}</p>${action}</div>`;
export function gate(what) {
  return `<div class="empty">${ic('lock')}<p><b>Create an account to use ${what}.</b></p><p class="small">Private spaces need an account so they stay yours alone.</p><button class="btn primary" data-act="go" data-arg="register">Create an account</button> <button class="btn" data-act="go" data-arg="login">Log in</button></div>`;
}
export function count(t) {
  const c = t.dataset.count,
    n = t.value.length,
    el = byId(c + '-count');
  if (el) {
    el.textContent = `${n} / ${CONFIG.charLimit}`;
    el.classList.toggle('over', n > CONFIG.charLimit);
  }
}
export function setErr(id, msg) {
  const el = document.querySelector(`.err[data-for="${id}"]`);
  if (el) el.textContent = msg || '';
  const f = byId(id);
  if (f) {
    f.classList.toggle('invalid', !!msg);
    if (msg) f.setAttribute('aria-invalid', 'true');
    else f.removeAttribute('aria-invalid');
    if (el && msg) {
      el.id = el.id || 'e-' + id;
      f.setAttribute('aria-describedby', el.id);
    }
  }
}
export function busy(btn, on, label) {
  if (!btn) return;
  if (on) {
    btn.dataset.l = btn.innerHTML;
    btn.innerHTML = `<span class="spin" aria-hidden="true"></span>${label || 'Working…'}`;
    btn.disabled = true;
  } else {
    btn.innerHTML = btn.dataset.l || btn.innerHTML;
    btn.disabled = false;
  }
}
