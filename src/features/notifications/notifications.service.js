import { uid } from '../../lib/dom.js';
import { S, persist } from '../../lib/store.js';
import { me } from '../../lib/session.js';

/** Notifications addressed to the signed-in account. Every notification names its recipient. */
export const visibleNotifs = () => S.notifs.filter((n) => n.to && n.to === me());

export const unread = () => visibleNotifs().filter((n) => !n.read).length;
/** Record a notification for one account (`to`). @param {{type:string, to:string, text:string, from?:string, seed?:string, issue?:string}} n */
export function notify(n) {
  if (!n.to) return;
  S.notifs.push({ id: uid(), ts: Date.now(), read: false, ...n });
  persist();
  if (typeof document !== 'undefined')
    document.querySelectorAll('.nbadge').forEach((b) => (b.textContent = unread() || ''));
}
