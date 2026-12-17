import { uid } from '../../lib/dom.js';
import { S, persist } from '../../lib/store.js';
import { me } from '../../lib/session.js';

/** Notifications addressed to the signed-in account (or to everyone, for sample notices). */
export const visibleNotifs = () => S.notifs.filter((n) => !n.to || n.to === me());

export const unread = () => visibleNotifs().filter((n) => !n.read).length;
export function notify(n) {
  S.notifs.push({ id: uid(), ts: Date.now(), read: false, ...n });
  persist();
  if (typeof document !== 'undefined')
    document.querySelectorAll('.nbadge').forEach((b) => (b.textContent = unread() || ''));
}
