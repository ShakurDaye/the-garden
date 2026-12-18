import { mine } from '../../lib/user-data.js';
import { go, needAccount, render } from '../../app/runtime.js';
import { coverSVG } from '../../components/branding/illustrations.js';
import { ICON, ic, sv } from '../../components/icons/icons.js';
import { emptyState, phead, toast } from '../../components/ui/ui.js';
import { T } from '../../config/branding.js';
import { esc } from '../../lib/dom.js';
import { S, V, persist } from '../../lib/store.js';

/** Fellowship Circles that exist. Created by authorized staff (no circles ship with the app). @returns {any[]} */
export const allCircles = () => (S.fellowshipCircles ||= []);
/** Real member count: registered accounts that have joined. @param {string} id */
export const memberCount = (id) => Object.values(S.userData || {}).filter((d) => (d.circles || []).includes(id)).length;

export function circles() {
  return (
    phead(T.groups) +
    (allCircles().length
      ? ''
      : emptyState(
          'circles',
          'No Fellowship Circles yet.',
          'Fellowship Circles will appear here when they become available.',
        )) +
    allCircles()
      .map((c) => {
        const j = mine().circles.includes(c.id);
        return `<div class="circle"><span class="cic" style="background:${c.color}">${c.icon in ICON ? sv(ICON[c.icon]) : ''}</span><div style="flex:1"><b><a href="#" data-act="openCircle" data-arg="${c.id}" style="color:inherit">${esc(c.name)}</a></b><p class="small muted" style="margin:0">${esc(c.kind)} · ${memberCount(c.id)} ${memberCount(c.id) === 1 ? 'member' : 'members'}</p><p class="small" style="margin:2px 0 0">${esc(c.about)}</p></div><button class="btn sm ${j ? '' : 'primary'}" data-act="joinCircle" data-arg="${c.id}" aria-pressed="${j}">${j ? 'Joined' : 'Join'}</button></div>`;
      })
      .join('')
  );
}
export function circlePage() {
  const c = allCircles().find((x) => x.id === V.arg);
  if (!c)
    return (
      phead(T.groups, 1) +
      emptyState('circles', 'Circle not found.', 'This Fellowship Circle doesn’t exist or is no longer available.')
    );
  const j = mine().circles.includes(c.id);
  return (
    phead(esc(c.name), 1) +
    `<div class="cover">${coverSVG(c.color, '#D9C496')}</div><div class="pinfo"><span class="cic avatar lg" style="background:${c.color};border-radius:24px">${sv(ICON[c.icon])}</span><div class="pactions"><button class="btn sm ${j ? '' : 'primary'}" data-act="joinCircle" data-arg="${c.id}">${j ? 'Leave circle' : 'Join circle'}</button></div><h1>${esc(c.name)}</h1><p class="muted">${esc(c.kind)} · ${memberCount(c.id)} ${memberCount(c.id) === 1 ? 'member' : 'members'}</p><p>${esc(c.about)}</p></div>
 <div class="sect stack"><div class="card"><h3>${ic('megaphone')} Announcement</h3><p style="margin:0">${c.ann ? esc(c.ann) : '<span class="muted">No announcements yet.</span>'}</p></div><div class="card"><h3>Group prayer requests</h3><p class="small muted">Placeholder: members will share requests visible only to this circle.</p></div><div class="card"><h3>Group study</h3><p class="small muted">Placeholder: shared reading schedule and discussion threads.</p></div></div>`
  );
}
export const actions = {
  openCircle: (id) => go('circle', id),
  joinCircle: (id) => {
    if (needAccount('join ' + T.groups)) return;
    const i = mine().circles.indexOf(id);
    i > -1 ? mine().circles.splice(i, 1) : mine().circles.push(id);
    persist();
    toast(i > -1 ? 'You left the circle' : 'Welcome to the circle!');
    render();
  },
};
