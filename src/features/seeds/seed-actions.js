// Actions on a Seed card: Amen, Save, Share a Seed (and undo), the card menu, edit and delete.
import { go, needAccount, openModal, render } from '../../app/runtime.js';
import { ICON, sv } from '../../components/icons/icons.js';
import { setErr, toast } from '../../components/ui/ui.js';
import { attempt } from '../../components/ui/service-call.js';
import { T } from '../../config/branding.js';
import { byId, esc } from '../../lib/dom.js';
import { profile } from '../../lib/session.js';
import { S, V } from '../../lib/store.js';
import { moderate } from '../moderation/moderation.service.js';
import { cimg } from './composer.view.js';
import { deleteSeed, findSeed, hasShared, shareSeed, toggleAmen, toggleSave, unshareSeed } from './seeds.service.js';

function share(id, reflection) {
  if (!attempt(() => shareSeed(S.user, id, reflection), { share: 'sh-refl' }).ok) return;
  V.pop = id + 'share';
  V.modal = null;
  toast(`Seed shared with your ${T.followers}`);
  render();
}

export const actions = {
  amen: (id) => {
    if (needAccount('give an Amen')) return;
    const r = attempt(() => toggleAmen(S.user, id));
    if (!r.ok) return;
    V.pop = r.value ? id + 'amen' : null;
    render();
  },
  save: (id) => {
    if (needAccount('save Seeds')) return;
    const r = attempt(() => toggleSave(S.user, id));
    if (!r.ok) return;
    V.pop = r.value ? id + 'save' : null;
    toast(r.value ? `Added to your ${T.saved}` : `Removed from ${T.saved}`);
    render();
  },
  share: (id) => {
    if (needAccount('share Seeds')) return;
    if (hasShared(id)) {
      if (attempt(() => unshareSeed(S.user, id)).ok) {
        toast('Share undone');
        render();
      }
    } else openModal({ type: 'share', id });
  },
  doShare: (id) => share(id, ''),
  menu: (id) => {
    V.menu = V.menu === id ? null : id;
    render();
    document.querySelector('.menu button')?.focus();
  },
  editSeed: (id) => {
    V.menu = null;
    const s = findSeed(id);
    if (!s || s.a !== S.user?.username) return toast('You can only change your own Seeds.');
    cimg.c3 = s.img && !s.img.svg ? s.img : null;
    openModal({ type: 'edit', id });
  },
  delSeed: (id) => {
    V.menu = null;
    const s = findSeed(id);
    if (!s || s.a !== S.user?.username) return toast('You can only change your own Seeds.');
    openModal({
      type: 'confirm',
      title: s.share ? 'Remove share?' : 'Delete Seed?',
      text: s.share
        ? 'This removes your share. The original Seed is not affected.'
        : 'This permanently deletes your Seed and its replies. This cannot be undone.',
      ok: s.share ? 'Remove' : 'Delete',
      danger: 1,
      act: 'doDel',
      arg: id,
    });
  },
  doDel: (id) => {
    V.modal = null;
    const r = attempt(() => deleteSeed(S.user, id));
    if (!r.ok) return render();
    toast(r.value.wasShare ? 'Share removed' : 'Seed deleted');
    if (V.view === 'seed') go('feed');
    else render();
  },
};

export const forms = {
  shareRefl(f) {
    const t = byId('sh-refl').value.trim();
    if (!t) {
      setErr('sh-refl', 'Add a reflection, or use “Share to my Connections”.');
      return;
    }
    if (moderate(t).d === 'reject') {
      setErr('sh-refl', 'This reflection may violate the Community Guidelines (simulated check).');
      return;
    }
    share(f.dataset.id, t);
  },
};

export const modals = {
  share: (m) => {
    const o = findSeed(m.id);
    if (!o) return '';
    return `<h2 id="mt">${T.share}</h2><p class="muted small">Your share keeps ${esc(profile(o.a).name)}'s name on the original Seed.</p><button class="opt" data-act="doShare" data-arg="${o.id}">${sv(ICON.SeedIcon)}<span><b>Share to my Connections</b><span>Share the original Seed as it is.</span></span></button><form data-form="shareRefl" data-id="${o.id}"><div class="field"><label for="sh-refl">Or add a personal reflection</label><textarea class="input" id="sh-refl" placeholder="Why did this Seed encourage you?"></textarea><div class="err" data-for="sh-refl"></div></div><button class="btn primary" type="submit">Share with reflection</button></form><div class="quote" style="margin-top:14px;cursor:default"><div class="shead"><b>${esc(profile(o.a).name)}</b><span class="un">@${esc(o.a)}</span></div><p class="stext">${esc(o.t)}</p></div>`;
  },
};
