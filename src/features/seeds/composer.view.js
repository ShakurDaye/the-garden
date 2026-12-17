// Plant a Seed: the composer (feed, pop-up and edit), image attachment and preview.
import { needAccount, openModal, render } from '../../app/runtime.js';
import { ic } from '../../components/icons/icons.js';
import { avatar, busy, setErr, toast } from '../../components/ui/ui.js';
import { attempt } from '../../components/ui/service-call.js';
import { CONFIG, T } from '../../config/branding.js';
import { byId, esc, sleep } from '../../lib/dom.js';
import { me, profile } from '../../lib/session.js';
import { S, V } from '../../lib/store.js';
import { mine } from '../../lib/user-data.js';
import { canPost, moderate } from '../moderation/moderation.service.js';
import { notify } from '../notifications/notifications.service.js';
import { seedInner } from './seed-card.view.js';
import { createSeed, findSeed, seedInputErrors, updateSeed } from './seeds.service.js';

/** Simulated delay of the moderation check, so the loading state is visible. */
const MODERATION_DELAY_MS = 900;
/** When the preview simulates another member's Amen on a new Seed. */
const SIMULATED_AMEN_DELAY_MS = 5000;

const BYTES_PER_MB = 1024 * 1024;

/** Images attached in each composer instance, until planted. */
export const cimg = {};

export const imgPrev = (cid) =>
  `<div class="cmp-img"><img src="${cimg[cid].src}" alt="Selected image preview"><button type="button" class="iconbtn" data-act="rmImg" data-arg="${cid}" aria-label="Remove image">${ic('x')}</button></div>`;

/** @param {string} cid composer id: c1 (feed), c2 (pop-up), c3 (edit) */
export function composer(cid, { edit = null } = {}) {
  const u = me();
  const e = edit || {};
  if (u && !canPost())
    return `<div class="composer"><div class="result no" style="margin:0"><b>Your account is ${esc(mine().accountStatus.toLowerCase())}.</b> ${mine().accountStatus === 'Posting Restricted' ? 'You can read and send Amens, but you cannot plant Seeds or reply for 24 hours.' : 'Planting Seeds is unavailable during this period.'} <a href="#" data-act="go" data-arg="settings">See account status and appeal</a>.</div></div>`;
  return `<form class="composer" data-form="plant" data-cid="${cid}" ${edit ? `data-edit="${edit.id}"` : ''} novalidate>
 <div class="cmp-row">${u ? avatar(u) : `<span class="avatar" style="background:var(--sage)" aria-hidden="true">${ic('user')}</span>`}<label class="sr" for="${cid}-text">What has God placed on your heart today?</label><textarea id="${cid}-text" class="input" placeholder="What has God placed on your heart today?" data-count="${cid}">${esc(e.t || '')}</textarea></div>
 <div class="err cmp-sub" data-for="${cid}-text"></div>
 <div class="cmp-fields"><select class="input" id="${cid}-cat" aria-label="Seed category"><option value="">Category…</option>${CONFIG.categories.map((c) => `<option ${e.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select><input class="input" id="${cid}-ref" placeholder="Scripture reference (optional), e.g. John 3:16" aria-label="Scripture reference" value="${esc(e.ref || '')}"></div>
 <div class="err cmp-sub" data-for="${cid}-cat"></div><div class="err cmp-sub" data-for="${cid}-ref"></div>
 <div id="${cid}-imgprev">${cimg[cid] ? imgPrev(cid) : ''}</div><div class="err cmp-sub" data-for="${cid}-img"></div>
 <div id="${cid}-preview"></div>
 <div class="cmp-bar"><label class="iconbtn" title="Attach image" style="color:var(--accent-ink)">${ic('image')}<span class="sr">Attach image</span><input type="file" accept="image/png,image/jpeg,image/gif,image/webp" class="sr" data-change="seedImage" data-img="${cid}"></label><button type="button" class="btn ghost sm" data-act="previewSeed" data-arg="${cid}">${ic('eye')}Preview</button><span class="count" id="${cid}-count" aria-live="polite">${(e.t || '').length} / ${CONFIG.charLimit}</span><button class="btn primary" type="submit" id="${cid}-btn">${edit ? 'Save changes' : T.plant}</button></div>
 <div id="${cid}-result" aria-live="polite"></div>
 ${!u ? '' : `<p class="tiny muted cmp-sub" style="margin-top:8px">Moderation is simulated in this preview. Try “you’re an idiot” to see a rejection, or include a link to see a Seed held for review.</p>`}
 </form>`;
}

const readComposer = (cid) => ({
  t: byId(cid + '-text').value.trim(),
  cat: byId(cid + '-cat').value,
  ref: byId(cid + '-ref').value.trim(),
});

export const actions = {
  compose: () => {
    if (needAccount('plant a Seed')) return;
    openModal({ type: 'compose' });
  },
  rmImg: (cid) => {
    delete cimg[cid];
    byId(cid + '-imgprev').innerHTML = '';
  },
  previewSeed: (cid) => {
    const { t, cat, ref } = readComposer(cid);
    const pv = byId(cid + '-preview');
    if (pv.innerHTML) {
      pv.innerHTML = '';
      return;
    }
    if (!t) {
      setErr(cid + '-text', 'Write something to preview.');
      return;
    }
    pv.innerHTML = `<div class="preview"><p class="tiny muted" style="padding:8px 14px 0;margin:0">Preview · not yet planted</p><article class="seed" style="border:0">${avatar(me())}<div class="body"><div class="shead"><b>${esc(profile(me()).name)}</b><span class="un">@${esc(me())}</span><span class="tm">· now</span>${cat ? `<span class="tag">${esc(cat)}</span>` : ''}</div>${seedInner({ t, ref, img: cimg[cid] || null, status: 'live' })}</div></article></div>`;
  },
};

export const forms = {
  async plant(f) {
    if (needAccount('plant a Seed')) return;
    const cid = f.dataset.cid;
    const editId = f.dataset.edit;
    const input = readComposer(cid);
    const ids = { t: cid + '-text', cat: cid + '-cat', ref: cid + '-ref' };
    const errors = seedInputErrors(input);
    for (const [k, id] of Object.entries(ids)) setErr(id, errors[k] || '');
    if (Object.keys(errors).length) return;
    const btn = byId(cid + '-btn');
    const res = byId(cid + '-result');
    res.innerHTML = '';
    busy(btn, 1, 'Checking…');
    await sleep(MODERATION_DELAY_MS);
    busy(btn, 0);
    const m = moderate(input.t + ' ' + input.ref);
    if (m.d === 'reject') {
      V.lastRejected = input.t;
      res.innerHTML = `<div class="result no" role="alert"><b>Your Seed could not be published because it may violate The Garden's Community Guidelines.</b> Please review your content and try again.<br><span class="small">Reason (simulated check): ${esc(m.why)} · <a href="#" data-act="go" data-arg="guidelines">Community Guidelines</a> · <a href="#" data-act="appealSeed">Request a review</a></span></div>`;
      return;
    }
    const status = m.d === 'hold' ? 'held' : 'live';
    const img = cimg[cid] || null;
    if (editId) {
      if (!attempt(() => updateSeed(S.user, editId, { ...input, img, status }), ids).ok) return;
      delete cimg[cid];
      V.modal = null;
      toast(status === 'held' ? 'Changes saved and held for review (simulated)' : 'Seed updated');
      render();
      return;
    }
    const created = attempt(() => createSeed(S.user, { ...input, img, status }), ids);
    if (!created.ok) return;
    const seed = created.value;
    delete cimg[cid];
    byId(cid + '-text').value = '';
    byId(cid + '-ref').value = '';
    byId(cid + '-cat').value = '';
    V.modal = null;
    if (status === 'held') {
      render();
      toast('Held for review (simulated)');
      const r = byId('c1-result');
      if (r)
        r.innerHTML = `<div class="result hold" role="status"><b>Your Seed is being reviewed.</b> ${esc(m.why)}. A moderator will look at it before it becomes public. Only you can see it for now. (Simulated)</div>`;
      return;
    }
    V.filter = V.view === 'feed' ? V.filter : 'foryou';
    render();
    toast('Your Seed has been planted');
    const r = byId('c1-result');
    if (r)
      r.innerHTML = `<div class="result ok" role="status">Your Seed has been planted. It passed the simulated moderation check.</div>`;
    setTimeout(() => {
      seed.amens++;
      notify({
        type: 'amen',
        to: seed.a,
        from: 'graceinbloom',
        text: 'gave your Seed an Amen (simulated)',
        seed: seed.id,
      });
    }, SIMULATED_AMEN_DELAY_MS);
  },
};

export const modals = {
  compose: () => `<h2 id="mt">${T.plant}</h2>${composer('c2')}`,
  edit: (m) => `<h2 id="mt">Edit Seed</h2>${composer('c3', { edit: findSeed(m.id) })}`,
};

export const changes = {
  /** Check and preview an image attached to a Seed. */
  seedImage: (t) => {
    const cid = t.dataset.img;
    const file = t.files[0];
    setErr(cid + '-img', '');
    if (!file) return;
    if (!/^image\/(png|jpeg|gif|webp)$/.test(file.type)) {
      setErr(cid + '-img', 'Please choose a PNG, JPEG, GIF or WebP image.');
      t.value = '';
      return;
    }
    if (file.size > CONFIG.maxImageMB * BYTES_PER_MB) {
      setErr(cid + '-img', `Images must be ${CONFIG.maxImageMB} MB or smaller.`);
      t.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      cimg[cid] = { src: reader.result, alt: file.name };
      byId(cid + '-imgprev').innerHTML = imgPrev(cid);
    };
    reader.readAsDataURL(file);
  },
};
