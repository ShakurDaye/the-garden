import { memberIssueItems, adminItems } from '../navigation/nav-items.js';
import { render } from '../../app/runtime.js';
import { markSVG, wordmark } from '../branding/logos.js';
import { ICON, ic, sv } from '../icons/icons.js';
import { avatar, themeBtn } from '../ui/ui.js';
import { T } from '../../config/branding.js';
import { CIRCLES, ENC, USERS } from '../../content/demo-data.js';
import { dayIdx } from '../../content/scripture.js';
import { unread } from '../../features/notifications/notifications.service.js';
import { liveSeeds } from '../../features/seeds/seeds.view.js';
import { esc } from '../../lib/dom.js';
import { journeyName, me, profile } from '../../lib/session.js';
import { S, V } from '../../lib/store.js';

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
export function navLinks(extra = '') {
  const mine = memberIssueItems(),
    adm = adminItems();
  return (
    NAV.map(link).join('') +
    mine.map(link).join('') +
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
 <aside class="rrail" aria-label="Community">${rail()}</aside>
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
 ${V.drawer ? `<div class="drawer" data-act="closeDrawer"><div class="panel" data-stop="1" role="dialog" aria-label="Menu"><div class="row between" style="padding:0 6px 10px"><span class="hlogo">${markSVG()}${wordmark(20)}</span><button class="iconbtn" data-act="closeDrawer" aria-label="Close menu">${ic('x')}</button></div><nav class="nav">${navLinks(`<a href="#" data-act="go" data-arg="brand">${ic('palette')}<span class="lbl">Brand assets</span></a>`)}${u ? `<button data-act="logout">${ic('logout')}<span class="lbl">Log out</span></button>` : `<a href="#" data-act="go" data-arg="register">${ic('user')}<span class="lbl">Create account</span></a>`}</nav><p class="sim" style="margin:12px 6px">Preview · data is simulated</p></div></div>` : ''}
 </div>`;
}
export function rail() {
  const grow = liveSeeds()
    .filter((s) => !s.share)
    .sort((a, b) => b.amens - a.amens)
    .slice(0, 3);
  const sug = Object.keys(USERS)
    .filter((u) => !S.follows.includes(u) && !S.blocked.includes(u))
    .slice(0, 3);
  return `<div class="card" style="background:var(--hero);color:#F5F2E8;border-color:var(--hero-line)"><h3 style="color:var(--gold)">Daily encouragement</h3><p class="serif" style="font-size:20px;line-height:1.3;margin:0">${esc(ENC[dayIdx() % ENC.length])}</p></div>
 <div class="card"><h3>${T.trending}</h3>${grow.map((s) => `<div class="ritem"><div class="grow"><span>${esc(s.cat)} · ${sv(ICON.PrayingHandsIcon)} ${s.amens}</span><b style="font-weight:500"><a href="#" data-act="openSeed" data-arg="${s.id}" style="color:inherit;text-decoration:none">${esc(s.t.slice(0, 80))}${s.t.length > 80 ? '…' : ''}</a></b></div></div>`).join('')}</div>
 <div class="card"><h3>Suggested connections</h3>${sug.length ? sug.map((u) => `<div class="ritem">${avatar(u, 'sm')}<div class="grow"><b>${esc(USERS[u].name)}</b><span>@${u}</span></div><button class="btn sm" data-act="follow" data-arg="${u}">Follow</button></div>`).join('') : '<p class="small muted">You are connected with everyone suggested.</p>'}</div>
 <div class="card"><h3>${T.groups}</h3>${CIRCLES.slice(0, 3)
   .map(
     (c) =>
       `<div class="ritem"><div class="grow"><b><a href="#" data-act="openCircle" data-arg="${c.id}" style="color:inherit;text-decoration:none">${c.name}</a></b><span>${c.kind} · ${c.members} members</span></div></div>`,
   )
   .join('')}</div>
 <div class="card"><h3>Bible study groups</h3><div class="ritem"><div class="grow"><b>Romans Road Study</b><span>Thursdays · 7pm Eastern</span></div></div><div class="ritem"><div class="grow"><b>New Roots Q&amp;A</b><span>Sundays · 5pm Eastern</span></div></div></div>
 <div class="card"><h3>Community announcements</h3><p class="small" style="margin:0">Welcome to the preview of The Garden. Sample groups and Seeds are fictional; nothing here is posted publicly.</p></div>`;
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
