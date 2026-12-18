import { mine } from '../../lib/user-data.js';
import { needAccount, openModal, render } from '../../app/runtime.js';
import { toast } from '../../components/ui/ui.js';
import { me, profile } from '../../lib/session.js';
import { notify } from '../notifications/notifications.service.js';
import { V, persist } from '../../lib/store.js';

export const actions = {
  follow: (u) => {
    if (needAccount('connect with believers')) return;
    const i = mine().follows.indexOf(u);
    if (i > -1) {
      mine().follows.splice(i, 1);
      toast(`Unfollowed @${u}`);
    } else {
      mine().follows.push(u);
      notify({ type: 'follow', to: u, from: me(), text: 'added you to their Connections' });
      toast(`You are now connected with ${profile(u).name}`);
    }
    V.menu = null;
    persist();
    render();
  },
  mute: (u) => {
    if (needAccount('mute accounts')) return;
    const i = mine().muted.indexOf(u);
    if (i > -1) {
      mine().muted.splice(i, 1);
      toast(`Unmuted @${u}`);
    } else {
      mine().muted.push(u);
      toast(`Muted @${u}. You won't see their Seeds.`);
    }
    V.menu = null;
    persist();
    render();
  },
  block: (u) => {
    if (needAccount('block accounts')) return;
    const i = mine().blocked.indexOf(u);
    if (i > -1) {
      mine().blocked.splice(i, 1);
      toast(`Unblocked @${u}`);
      V.menu = null;
      persist();
      render();
    } else
      openModal({
        type: 'confirm',
        title: `Block @${u}?`,
        text: 'They will not be able to see your Seeds or interact with you, and their Seeds will be hidden from you.',
        ok: 'Block',
        danger: 1,
        act: 'doBlock',
        arg: u,
      });
  },
  doBlock: (u) => {
    mine().blocked.push(u);
    mine().follows = mine().follows.filter((x) => x !== u);
    V.menu = null;
    V.modal = null;
    persist();
    toast(`Blocked @${u}`);
    render();
  },
};
