import { needAccount, openModal, render } from '../../app/runtime.js';
import { toast } from '../../components/ui/ui.js';
import { profile } from '../../lib/session.js';
import { S, V, persist } from '../../lib/store.js';

export const actions = {
  follow: (u) => {
    if (needAccount('connect with believers')) return;
    const i = S.follows.indexOf(u);
    if (i > -1) {
      S.follows.splice(i, 1);
      toast(`Unfollowed @${u}`);
    } else {
      S.follows.push(u);
      toast(`You are now connected with ${profile(u).name}`);
    }
    V.menu = null;
    persist();
    render();
  },
  mute: (u) => {
    if (needAccount('mute accounts')) return;
    const i = S.muted.indexOf(u);
    if (i > -1) {
      S.muted.splice(i, 1);
      toast(`Unmuted @${u}`);
    } else {
      S.muted.push(u);
      toast(`Muted @${u}. You won't see their Seeds.`);
    }
    V.menu = null;
    persist();
    render();
  },
  block: (u) => {
    if (needAccount('block accounts')) return;
    const i = S.blocked.indexOf(u);
    if (i > -1) {
      S.blocked.splice(i, 1);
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
    S.blocked.push(u);
    S.follows = S.follows.filter((x) => x !== u);
    V.menu = null;
    V.modal = null;
    persist();
    toast(`Blocked @${u}`);
    render();
  },
};
