import { mine } from '../../lib/user-data.js';
import { visibleNotifs } from './notifications.service.js';
import { go, pushHist, render } from '../../app/runtime.js';
import { ICON, ic, sv } from '../../components/icons/icons.js';
import { gate, phead } from '../../components/ui/ui.js';
import { USERS } from '../../content/demo-data.js';
import { ago, esc } from '../../lib/dom.js';
import { S, V, persist } from '../../lib/store.js';

export function notifications() {
  if (!S.user) return phead('Notifications') + gate('notifications');
  const L = visibleNotifs()
    .filter((n) => mine().notifPrefs[n.type] !== false)
    .filter((n) => V.notifTab === 'all' || !n.read);
  const nic = {
    amen: 'PrayingHandsIcon',
    reply: 'CloudReplyIcon',
    share: 'SeedIcon',
    follow: 'user',
    mention: 'at',
    circle: 'megaphone',
    mod: 'shield',
    issue: 'flag',
  };
  return (
    `<div class="phead"><h1>Notifications</h1><button class="btn sm ghost" data-act="readAll">${ic('check')}Mark all read</button></div><div class="tabs" role="tablist"><button role="tab" aria-selected="${V.notifTab === 'all'}" data-act="ntab" data-arg="all">All</button><button role="tab" aria-selected="${V.notifTab === 'unread'}" data-act="ntab" data-arg="unread">Unread</button></div>` +
    (L.length
      ? L.sort((a, b) => b.ts - a.ts)
          .map(
            (n) =>
              `<button class="notif ${n.read ? '' : 'unread'}" data-act="notif" data-arg="${n.id}"><span class="nic ${n.type}">${sv(ICON[nic[n.type]], n.type === 'amen' ? '' : '')}</span><span style="flex:1"><span>${n.from && USERS[n.from] ? `<b>${esc(USERS[n.from].name)}</b> ` : ''}${esc(n.text)}</span><span class="tiny muted" style="display:block">${ago(n.ts)}${n.read ? '' : ' · New'}</span></span></button>`,
          )
          .join('')
      : `<div class="empty">${ic('bell')}<p>You're all caught up.</p></div>`) +
    '<p class="note" style="margin-top:14px">Sample notifications. Real-time delivery arrives with the backend.</p>'
  );
}
export const actions = {
  notif: (id) => {
    const n = S.notifs.find((x) => x.id === id);
    n.read = true;
    persist();
    if (n.seed) {
      pushHist();
      go('seed', n.seed);
    } else if (n.type === 'circle') {
      pushHist();
      go('circle', n.from);
    } else if (n.type === 'follow') {
      pushHist();
      go('profile', n.from);
    } else if (n.type === 'issue' && n.issue) {
      pushHist();
      go('my-issue', n.issue);
    } else if (n.type === 'mod') go('guidelines');
    else render();
  },
  readAll: () => {
    visibleNotifs().forEach((n) => (n.read = true));
    persist();
    render();
  },
  ntab: (k) => {
    V.notifTab = k;
    render();
  },
};
