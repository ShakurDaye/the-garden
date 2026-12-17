import { adminItems } from '../navigation/nav-items.js';
import { helpSupport } from '../navigation/help-support.js';
import { render } from '../../app/runtime.js';
import { markSVG, wordmark } from '../branding/logos.js';
import { ICON, ic, sv } from '../icons/icons.js';
import { avatar, themeBtn } from '../ui/ui.js';
import { T } from '../../config/branding.js';
import { unread } from '../../features/notifications/notifications.service.js';
import { esc } from '../../lib/dom.js';
import { journeyName, me, profile } from '../../lib/session.js';
import { V } from '../../lib/store.js';

export const NAV = [
  ['home', 'Home', 'home'],
  ['feed', T.feed, 'feed'],
  ['explore', 'Explore', 'explore'],
  ['study', 'Bible Study', 'study'],
  ['devotionals', 'Devotionals', 'devo'],
  ['circles', T.groups, 'circles'],
  ['prayer', T.journal, 'closet'],
  ['notifications', 'Notifications', 'bell'],
  ['saved', T.saved, 'SavedSeedIcon'],
  ['profile', 'Profile', 'user'],
  ['settings', 'Settings', 'gear'],
];
const link = ([v, l, i]) =>
  `<a href="#" data-act="go" data-arg="${v}" ${V.view === v || (V.view === 'admin-issue' && v === 'admin-issues') || (V.view === 'my-issue' && v === 'my-issues') ? 'aria-current="page"' : ''}>${ic(i)}<span class="lbl">${l}</span>${v === 'notifications' ? `<span class="nbadge">${unread() || ''}</span>` : ''}</a>`;
/** @param {string} extra @param {'side'|'drawer'} place */
export function navLinks(extra = '', place = 'side') {
  const adm = adminItems();
  return (
    NAV.map(link).join('') +
    helpSupport(place) +
    (adm.length ? `<p class="navhead lbl">Administration</p>` + adm.map(link).join('') : '') +
    extra
  );
}
export function shell(content) {
  const u = me();
  const chip = u
    ? `<div class="me-chip">${avatar(u, 'sm')}<div class="who"><b>${esc(profile(u).name)}</b><span>@${esc(u)}</span></div><button class="iconbtn" data-act="logout" aria-label="Log out" title="Log out">${ic('logout')}</button></div>`
    : `<div class="me-chip"><div class="who"><b>Exploring as a guest</b><span>${journeyName(V.pending) || 'The Garden'}</span></div><button class="btn primary sm" data-act="go" data-arg="register">Join</button></div>`;
  return `<div class="shell">
 <aside class="lnav" aria-label="Main navigation"><a class="hlogo" href="#" data-act="go" data-arg="home">${markSVG()}${wordmark(22)}</a>
 <nav class="nav">${navLinks()}</nav>
 <button class="btn primary plant" data-act="compose" aria-label="${T.plant}">${sv(ICON.SeedIcon)}<span class="lbl">${T.plant}</span></button>
 <div class="row" style="padding:10px 6px">${themeBtn()}<span class="tiny muted simnote">Preview · data is simulated</span></div>
 ${chip}</aside>
 <header class="mtop"><button class="iconbtn" data-act="drawer" aria-label="Open menu">${ic('menu')}</button><a class="hlogo" href="#" data-act="go" data-arg="home">${markSVG()}${wordmark(20)}</a>${themeBtn()}</header>
 <main class="center" id="main">${content}</main>
 <nav class="bnav" aria-label="Primary">${[
   ['home', 'Home', 'home'],
   ['feed', 'Feed', 'feed'],
   ['explore', 'Explore', 'explore'],
   ['notifications', 'Alerts', 'bell'],
   ['profile', 'Profile', 'user'],
 ]
   .map(
     ([v, l, i]) =>
       `<a href="#" data-act="go" data-arg="${v}" ${V.view === v ? 'aria-current="page"' : ''}>${ic(i)}${l}${v === 'notifications' ? `<span class="nbadge">${unread() || ''}</span>` : ''}</a>`,
   )
   .join('')}</nav>
 <button class="fab" data-act="compose" aria-label="${T.plant}" title="${T.plant}">${ic('plus')}</button>
 ${V.drawer ? `<div class="drawer" data-act="closeDrawer"><div class="panel" data-stop="1" role="dialog" aria-label="Menu"><div class="row between" style="padding:0 6px 10px"><span class="hlogo">${markSVG()}${wordmark(20)}</span><button class="iconbtn" data-act="closeDrawer" aria-label="Close menu">${ic('x')}</button></div><nav class="nav">${navLinks(`<a href="#" data-act="go" data-arg="brand">${ic('palette')}<span class="lbl">Brand assets</span></a>`, 'drawer')}${u ? `<button data-act="logout">${ic('logout')}<span class="lbl">Log out</span></button>` : `<a href="#" data-act="go" data-arg="register">${ic('user')}<span class="lbl">Create account</span></a>`}</nav><p class="sim" style="margin:12px 6px">Preview · data is simulated</p></div></div>` : ''}
 </div>`;
}
export const actions = {
  drawer: () => {
    V.drawer = true;
    render();
    document.querySelector('.drawer .iconbtn')?.focus();
  },
  closeDrawer: () => {
    V.drawer = false;
    render();
  },
};
