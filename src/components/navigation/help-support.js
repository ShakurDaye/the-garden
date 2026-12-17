// @ts-check
/**
 * Help & Support: one question-mark button in the main navigation that opens a small menu
 * with Report an Issue and My Reported Issues. This is navigation only: it links to the
 * existing pages and holds no issue logic. Each option follows its own feature flag, and the
 * whole button follows `help_support_button` (see nav-items.js).
 *
 * Accessibility: menu-button pattern (aria-haspopup, aria-expanded, role=menu/menuitem),
 * arrow keys, Home/End, Escape returns focus to the button, Tab or a click outside closes it.
 */
import { V } from '../../lib/store.js';
import { esc } from '../../lib/dom.js';
import { render, go, pushHist } from '../../app/runtime.js';
import { ic } from '../icons/icons.js';
import { helpMenuItems } from './nav-items.js';

const HELP_VIEWS = ['report-issue', 'my-issues', 'my-issue'];
const LABEL = 'Help & Support';

/**
 * @param {'side'|'drawer'} place  The sidebar and the mobile menu each render their own copy.
 */
export function helpSupport(place) {
  const items = helpMenuItems();
  if (!items.length) return ''; // never show an empty menu
  const open = V.helpOpen === place;
  const active = HELP_VIEWS.includes(V.view);
  return `<div class="help-wrap" data-place="${place}">
  <button type="button" class="help-btn" id="help-btn-${place}" data-act="helpToggle" data-arg="${place}" aria-haspopup="menu" aria-expanded="${open}" aria-controls="help-menu-${place}" title="${esc(LABEL)}" ${active ? 'data-active="true"' : ''}>${ic('help')}<span class="lbl">${esc(LABEL)}</span></button>
  ${open ? `<div class="help-menu" id="help-menu-${place}" role="menu" aria-label="${esc(LABEL)}">${items.map(([view, label, icon]) => `<button type="button" role="menuitem" tabindex="-1" class="help-item" data-act="helpGo" data-arg="${view}" ${V.view === view || (view === 'my-issues' && V.view === 'my-issue') ? 'aria-current="page"' : ''}>${ic(icon)}<span>${esc(label)}</span></button>`).join('')}</div>` : ''}
  </div>`;
}

const menuItems = () =>
  /** @type {HTMLElement[]} */ ([...document.querySelectorAll(`#help-menu-${V.helpOpen} [role=menuitem]`)]);
const focusItem = (/** @type {number} */ i) => {
  const list = menuItems();
  if (list.length) list[(i + list.length) % list.length].focus();
};
const focusButton = (/** @type {string} */ place) => document.getElementById(`help-btn-${place}`)?.focus();

/** When the menu is pinned to the screen (collapsed sidebar), place it beside its button. */
function placeMenu(/** @type {string} */ place) {
  const menu = document.getElementById(`help-menu-${place}`);
  const btn = document.getElementById(`help-btn-${place}`);
  if (!menu || !btn || getComputedStyle(menu).position !== 'fixed') return;
  const r = btn.getBoundingClientRect();
  const edge = btn.closest('.lnav')?.getBoundingClientRect().right ?? r.right;
  menu.style.left = `${edge + 6}px`;
  menu.style.top = `${Math.max(8, Math.min(r.top, innerHeight - menu.offsetHeight - 8))}px`;
}

/** Close without stealing focus (used for Tab and outside clicks). */
export function closeHelpMenu() {
  if (!V.helpOpen) return false;
  V.helpOpen = null;
  return true;
}

export const actions = {
  helpToggle: (/** @type {string} */ place) => {
    if (!helpMenuItems().length) return;
    V.helpOpen = V.helpOpen === place ? null : place;
    render();
    if (V.helpOpen) {
      placeMenu(place);
      focusItem(0);
    } else focusButton(place);
  },
  helpGo: (/** @type {string} */ view) => {
    V.helpOpen = null;
    V.drawer = false;
    pushHist();
    go(view);
  },
};

export const keydowns = {
  /** @param {KeyboardEvent} e @returns {boolean} true when handled */
  helpMenu: (e) => {
    if (!V.helpOpen) return false;
    const place = V.helpOpen;
    const target = /** @type {HTMLElement} */ (e.target);
    if (e.key === 'Escape') {
      V.helpOpen = null;
      render();
      focusButton(place);
      return true;
    }
    if (!target.closest?.('.help-menu')) return false;
    const i = menuItems().indexOf(target);
    if (e.key === 'ArrowDown') focusItem(i + 1);
    else if (e.key === 'ArrowUp') focusItem(i - 1);
    else if (e.key === 'Home') focusItem(0);
    else if (e.key === 'End') focusItem(-1);
    else if (e.key === 'Tab') {
      // Let focus move on naturally; just close the menu.
      V.helpOpen = null;
      document.getElementById(`help-menu-${place}`)?.remove();
      document.getElementById(`help-btn-${place}`)?.setAttribute('aria-expanded', 'false');
      return true;
    } else return false;
    e.preventDefault();
    return true;
  },
};
