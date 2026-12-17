import { go, needAccount, openModal, pushHist, render } from '../../app/runtime.js';
import { scene } from '../../components/branding/illustrations.js';
import { ICON, ic, sv } from '../../components/icons/icons.js';
import { avatar, busy, phead, setErr, toast } from '../../components/ui/ui.js';
import { CONFIG, T } from '../../config/branding.js';
import { canPost, moderate } from '../moderation/moderation.service.js';
import { notify } from '../notifications/notifications.service.js';
import { ago, byId, esc, sleep, uid } from '../../lib/dom.js';
import { me, profile } from '../../lib/session.js';
import { S, V, persist } from '../../lib/store.js';
import { validRef } from '../../lib/validation.js';

export function liveSeeds() {
  return S.seeds.filter(
    (s) => (s.status === 'live' || s.a === me()) && !S.blocked.includes(s.a) && !S.muted.includes(s.a),
  );
}
export const findSeed = (id) => S.seeds.find((s) => s.id === id);
export const orig = (s) => (s.share ? findSeed(s.share.of) : s);
export function seedActions(o) {
  const p = (a) => (V.pop === o.id + a ? ' pop' : '');
  const sp = V.pop === o.id + 'share' ? ' sprouting' : '';
  return `<div class="acts">
 <button class="act amen${p('amen')}" data-act="amen" data-arg="${o.id}" aria-pressed="${o.amened}" aria-label="Amen, ${o.amens} ${o.amens === 1 ? 'reaction' : 'reactions'}" title="Amen">${sv(ICON.PrayingHandsIcon)}<span>${o.amens}</span></button>
 <button class="act reply" data-act="openSeed" data-arg="${o.id}" aria-label="Replies, ${o.replies.length}" title="Replies">${sv(ICON.CloudReplyIcon)}<span>${o.replies.length}</span></button>
 <button class="act share${sp}" data-act="share" data-arg="${o.id}" aria-pressed="${o.shared}" aria-label="${o.shared ? 'Undo share' : 'Share a Seed'}, ${o.sharesN} shares" title="${o.shared ? 'Undo share' : 'Share a Seed'}">${sv(ICON.SeedIcon)}<span>${o.sharesN}</span></button>
 <button class="act save${p('save')}" data-act="save" data-arg="${o.id}" aria-pressed="${o.saved}" aria-label="${o.saved ? 'Remove from Saved Seeds' : 'Save Seed'}" title="${o.saved ? 'Saved' : 'Save Seed'}">${sv(ICON.SavedSeedIcon)}</button></div>`;
}
export function seedInner(o) {
  return `${o.status === 'held' ? `<span class="tag warn pending">Held for review (simulated). Only you can see this.</span>` : ''}
 <p class="stext">${esc(o.t)}</p>${o.ref ? `<div><span class="sref">${ic('book')}${esc(o.ref)}</span></div>` : ''}
 ${o.img ? `<div class="simg">${o.img.svg ? scene(o.img.svg) : `<img src="${esc(o.img.src)}" alt="${esc(o.img.alt || 'Image attached to Seed')}">`}</div>` : ''}`;
}
export function seedCard(s, { main = false } = {}) {
  const o = orig(s);
  if (!o) return '';
  if (s.share && !s.share.refl) {
    return `<div style="position:relative"><div class="sharedby" style="padding:12px 18px 0;margin:0">${sv(ICON.SeedIcon)} ${s.a === me() ? 'You' : esc(profile(s.a).name)} shared</div>${seedCard(o)}</div>`;
  }
  const author = s.share ? s.a : o.a;
  const P = profile(author);
  const ownS = author === me();
  const body = s.share
    ? `<p class="stext">${esc(s.share.refl)}</p><div class="quote" data-act="openSeed" data-arg="${o.id}" role="link" tabindex="0" aria-label="Open shared Seed by ${esc(profile(o.a).name)}"><div class="shead"><b>${esc(profile(o.a).name)}</b><span class="un">@${esc(o.a)}</span><span class="tm">· ${ago(o.ts)}</span></div>${seedInner(o)}</div>`
    : seedInner(o);
  return `<article class="seed${main ? ' main' : ''}" style="position:relative" aria-label="Seed by ${esc(P.name)}">${avatar(author)}<div class="body">
 <div class="shead"><button class="nm" data-act="profile" data-arg="${esc(author)}">${esc(P.name)}</button><span class="un">@${esc(author)}</span><span class="tm">· <time datetime="${new Date(s.ts).toISOString()}">${ago(s.ts)}</time></span>${s.share ? '<span class="tag">Shared with reflection</span>' : `<span class="tag">${esc(o.cat)}</span>`}${o.edited && !s.share ? '<span class="tiny muted">edited</span>' : ''}
 <button class="iconbtn more" data-act="menu" data-arg="${s.id}" aria-label="More options" aria-haspopup="menu" aria-expanded="${V.menu === s.id}">${ic('more')}</button></div>
 ${body}${seedActions(o)}</div>
 ${V.menu === s.id ? seedMenu(s, ownS) : ''}</article>`;
}
export function seedMenu(s, own) {
  const a = s.share ? s.a : s.a;
  return `<div class="menu" role="menu">${own ? `${!s.share ? `<button role="menuitem" data-act="editSeed" data-arg="${s.id}">${ic('edit')}Edit Seed</button>` : ''}<button role="menuitem" class="danger" data-act="delSeed" data-arg="${s.id}">${ic('trash')}${s.share ? 'Remove share' : 'Delete Seed'}</button>` : `<button role="menuitem" data-act="follow" data-arg="${a}">${ic('user')}${S.follows.includes(a) ? 'Unfollow' : 'Follow'} @${esc(a)}</button><button role="menuitem" data-act="mute" data-arg="${a}">${ic('mute')}Mute @${esc(a)}</button><button role="menuitem" data-act="block" data-arg="${a}">${ic('block')}Block @${esc(a)}</button><button role="menuitem" class="danger" data-act="report" data-arg="${s.id}">${ic('flag')}Report Seed</button>`}</div>`;
}
export const cimg = {};
export function composer(cid, { edit = null } = {}) {
  const u = me();
  const e = edit || {};
  if (u && !canPost())
    return `<div class="composer"><div class="result no" style="margin:0"><b>Your account is ${esc(S.account.status.toLowerCase())}.</b> ${S.account.status === 'Posting Restricted' ? 'You can read and send Amens, but you cannot plant Seeds or reply for 24 hours.' : 'Planting Seeds is unavailable during this period.'} <a href="#" data-act="go" data-arg="settings">See account status and appeal</a>.</div></div>`;
  return `<form class="composer" data-form="plant" data-cid="${cid}" ${edit ? `data-edit="${edit.id}"` : ''} novalidate>
 <div class="cmp-row">${u ? avatar(u) : `<span class="avatar" style="background:var(--sage)" aria-hidden="true">${ic('user')}</span>`}<label class="sr" for="${cid}-text">What has God placed on your heart today?</label><textarea id="${cid}-text" class="input" placeholder="What has God placed on your heart today?" data-count="${cid}">${esc(e.t || '')}</textarea></div>
 <div class="err cmp-sub" data-for="${cid}-text"></div>
 <div class="cmp-fields"><select class="input" id="${cid}-cat" aria-label="Seed category"><option value="">Category…</option>${CONFIG.categories.map((c) => `<option ${e.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select><input class="input" id="${cid}-ref" placeholder="Scripture reference (optional), e.g. John 3:16" aria-label="Scripture reference" value="${esc(e.ref || '')}"></div>
 <div class="err cmp-sub" data-for="${cid}-cat"></div><div class="err cmp-sub" data-for="${cid}-ref"></div>
 <div id="${cid}-imgprev">${cimg[cid] ? imgPrev(cid) : ''}</div><div class="err cmp-sub" data-for="${cid}-img"></div>
 <div id="${cid}-preview"></div>
 <div class="cmp-bar"><label class="iconbtn" title="Attach image" style="color:var(--accent-ink)">${ic('image')}<span class="sr">Attach image</span><input type="file" accept="image/png,image/jpeg,image/gif,image/webp" class="sr" data-img="${cid}"></label><button type="button" class="btn ghost sm" data-act="previewSeed" data-arg="${cid}">${ic('eye')}Preview</button><span class="count" id="${cid}-count" aria-live="polite">${(e.t || '').length} / ${CONFIG.charLimit}</span><button class="btn primary" type="submit" id="${cid}-btn">${edit ? 'Save changes' : T.plant}</button></div>
 <div id="${cid}-result" aria-live="polite"></div>
 ${!u ? '' : `<p class="tiny muted cmp-sub" style="margin-top:8px">Moderation is simulated in this preview. Try “you’re an idiot” to see a rejection, or include a link to see a Seed held for review.</p>`}
 </form>`;
}
export const imgPrev = (cid) =>
  `<div class="cmp-img"><img src="${cimg[cid].src}" alt="Selected image preview"><button type="button" class="iconbtn" data-act="rmImg" data-arg="${cid}" aria-label="Remove image">${ic('x')}</button></div>`;
export function doShare(id, refl) {
  const o = findSeed(id);
  S.seeds.unshift({
    id: uid(),
    a: me(),
    ts: Date.now(),
    share: { of: id, refl },
    status: 'live',
    replies: [],
    amens: 0,
    sharesN: 0,
  });
  o.shared = true;
  o.sharesN++;
  V.pop = id + 'share';
  V.modal = null;
  persist();
  toast(`Seed shared with your ${T.followers}`);
  render();
}
export function seedPage() {
  const s = findSeed(V.arg);
  const o = s && orig(s);
  if (!o) return phead('Seed', 1) + '<div class="empty"><p>This Seed is no longer available.</p></div>';
  const to = V.replyTo || o.a;
  return (
    phead(T.replies, 1) +
    `<div class="thread">${seedCard(o, { main: true })}
 ${S.user ? (canPost() ? `<form class="composer" data-form="reply" data-seed="${o.id}" novalidate><p class="replying">Replying to <b>@${esc(to)}</b>${V.replyTo ? ` <a href="#" data-act="replyTo" data-arg="">(reply to the Seed instead)</a>` : ''}</p><div class="cmp-row">${avatar(me())}<label class="sr" for="rp-text">Write a reply</label><textarea class="input" id="rp-text" placeholder="Write a gracious reply…" data-count="rp"></textarea></div><div class="err cmp-sub" data-for="rp-text"></div><div class="cmp-bar"><span class="count" id="rp-count">0 / ${CONFIG.charLimit}</span><button class="btn primary" type="submit" id="rp-btn">Reply</button></div><div id="rp-result"></div></form>` : `<div class="composer"><div class="result no" style="margin:0">Replying is unavailable while your account is ${esc(S.account.status.toLowerCase())}.</div></div>`) : `<div class="composer"><button class="btn primary" data-act="go" data-arg="register">Create an account to reply</button></div>`}
 ${
   o.replies.length
     ? o.replies
         .filter((r) => !S.blocked.includes(r.a) && !S.muted.includes(r.a))
         .map(
           (r) =>
             `<article class="seed reply-item">${avatar(r.a, 'sm')}<div class="body"><div class="shead"><button class="nm" data-act="profile" data-arg="${esc(r.a)}">${esc(profile(r.a).name)}</button><span class="un">@${esc(r.a)}</span><span class="tm">· ${ago(r.ts)}</span>${r.status === 'held' ? '<span class="tag warn">Held for review (simulated)</span>' : ''}</div>${r.to ? `<p class="replying" style="margin:2px 0 0">Replying to @${esc(r.to)}</p>` : ''}<p class="stext">${esc(r.t)}</p><button class="act reply" data-act="replyTo" data-arg="${esc(r.a)}" aria-label="Reply to ${esc(profile(r.a).name)}">${sv(ICON.CloudReplyIcon)}<span>Reply</span></button></div></article>`,
         )
         .join('')
     : `<div class="empty">${sv(ICON.CloudReplyIcon)}<p>No replies yet. Offer the first word of encouragement.</p></div>`
 }</div>`
  );
}
export const actions = {
  compose: () => {
    if (needAccount('plant a Seed')) return;
    openModal({ type: 'compose' });
  },
  amen: (id) => {
    if (needAccount('give an Amen')) return;
    const o = findSeed(id);
    o.amened = !o.amened;
    o.amens += o.amened ? 1 : -1;
    V.pop = o.amened ? id + 'amen' : null;
    persist();
    render();
  },
  save: (id) => {
    if (needAccount('save Seeds')) return;
    const o = findSeed(id);
    o.saved = !o.saved;
    V.pop = o.saved ? id + 'save' : null;
    persist();
    toast(o.saved ? `Added to your ${T.saved}` : `Removed from ${T.saved}`);
    render();
  },
  share: (id) => {
    if (needAccount('share Seeds')) return;
    const o = findSeed(id);
    if (o.shared) {
      S.seeds = S.seeds.filter((s) => !(s.share && s.share.of === id && s.a === me()));
      o.shared = false;
      o.sharesN--;
      persist();
      toast('Share undone');
      render();
    } else openModal({ type: 'share', id });
  },
  doShare: (id) => doShare(id, ''),
  openSeed: (id) => {
    const s = findSeed(id);
    if (!s) return;
    pushHist();
    V.replyTo = null;
    go('seed', orig(s).id);
  },
  replyTo: (u) => {
    V.replyTo = u || null;
    render();
    byId('rp-text')?.focus();
  },
  menu: (id) => {
    V.menu = V.menu === id ? null : id;
    render();
    document.querySelector('.menu button')?.focus();
  },
  editSeed: (id) => {
    V.menu = null;
    cimg.c3 = findSeed(id).img && !findSeed(id).img.svg ? findSeed(id).img : null;
    openModal({ type: 'edit', id });
  },
  delSeed: (id) => {
    V.menu = null;
    const s = findSeed(id);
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
    const s = findSeed(id);
    if (s.share) {
      const o = findSeed(s.share.of);
      if (o) {
        o.shared = false;
        o.sharesN--;
      }
    } else {
      S.seeds.filter((x) => x.share && x.share.of === id).forEach((x) => (x.dead = 1));
      S.seeds = S.seeds.filter((x) => !x.dead);
    }
    S.seeds = S.seeds.filter((x) => x.id !== id);
    V.modal = null;
    persist();
    toast(s.share ? 'Share removed' : 'Seed deleted');
    if (V.view === 'seed') go('feed');
    else render();
  },
  rmImg: (cid) => {
    delete cimg[cid];
    byId(cid + '-imgprev').innerHTML = '';
  },
  previewSeed: (cid) => {
    const t = byId(cid + '-text').value.trim(),
      cat = byId(cid + '-cat').value,
      ref = byId(cid + '-ref').value.trim();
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
    const cid = f.dataset.cid,
      editId = f.dataset.edit;
    const t = byId(cid + '-text').value.trim(),
      cat = byId(cid + '-cat').value,
      ref = byId(cid + '-ref').value.trim();
    const e = {
      [cid + '-text']: !t
        ? 'Write something before planting your Seed.'
        : t.length > CONFIG.charLimit
          ? `Seeds can be up to ${CONFIG.charLimit} characters (${t.length - CONFIG.charLimit} over).`
          : '',
      [cid + '-cat']: cat ? '' : 'Choose a category.',
      [cid + '-ref']: ref && !validRef(ref) ? 'Use a valid reference, like John 3:16 or Psalm 23.' : '',
    };
    let bad = 0;
    for (const k in e) {
      setErr(k, e[k]);
      if (e[k]) bad = 1;
    }
    if (bad) return;
    const btn = byId(cid + '-btn'),
      res = byId(cid + '-result');
    res.innerHTML = '';
    busy(btn, 1, 'Checking…');
    await sleep(900);
    busy(btn, 0);
    const m = moderate(t + ' ' + ref);
    if (m.d === 'reject') {
      V.lastRejected = t;
      res.innerHTML = `<div class="result no" role="alert"><b>Your Seed could not be published because it may violate The Garden's Community Guidelines.</b> Please review your content and try again.<br><span class="small">Reason (simulated check): ${esc(m.why)} · <a href="#" data-act="go" data-arg="guidelines">Community Guidelines</a> · <a href="#" data-act="appealSeed">Request a review</a></span></div>`;
      return;
    }
    const img = cimg[cid] || null;
    if (editId) {
      const s = findSeed(editId);
      Object.assign(s, {
        t,
        cat,
        ref,
        img: img || (s.img && s.img.svg ? s.img : null),
        edited: true,
        status: m.d === 'hold' ? 'held' : 'live',
      });
      delete cimg[cid];
      V.modal = null;
      persist();
      toast(m.d === 'hold' ? 'Changes saved and held for review (simulated)' : 'Seed updated');
      render();
      return;
    }
    const s = {
      id: uid(),
      a: me(),
      t,
      cat,
      ref,
      img,
      ts: Date.now(),
      amens: 0,
      amened: false,
      saved: false,
      shared: false,
      sharesN: 0,
      replies: [],
      status: m.d === 'hold' ? 'held' : 'live',
    };
    S.seeds.unshift(s);
    delete cimg[cid];
    byId(cid + '-text').value = '';
    byId(cid + '-ref').value = '';
    byId(cid + '-cat').value = '';
    persist();
    if (m.d === 'hold') {
      V.modal = null;
      render();
      toast('Held for review (simulated)');
      const r = byId('c1-result');
      if (r)
        r.innerHTML = `<div class="result hold" role="status"><b>Your Seed is being reviewed.</b> ${esc(m.why)}. A moderator will look at it before it becomes public. Only you can see it for now. (Simulated)</div>`;
      return;
    }
    V.modal = null;
    V.filter = V.view === 'feed' ? V.filter : 'foryou';
    render();
    toast('Your Seed has been planted');
    const r = byId('c1-result');
    if (r)
      r.innerHTML = `<div class="result ok" role="status">Your Seed has been planted. It passed the simulated moderation check.</div>`;
    setTimeout(() => {
      s.amens++;
      notify({ type: 'amen', from: 'graceinbloom', text: 'gave your Seed an Amen (simulated)', seed: s.id });
    }, 5000);
  },
  async reply(f) {
    const id = f.dataset.seed,
      t = byId('rp-text').value.trim();
    const e = !t
      ? 'Write a reply first.'
      : t.length > CONFIG.charLimit
        ? `Replies can be up to ${CONFIG.charLimit} characters.`
        : '';
    setErr('rp-text', e);
    if (e) return;
    const btn = byId('rp-btn');
    busy(btn, 1, 'Checking…');
    await sleep(700);
    busy(btn, 0);
    const m = moderate(t);
    if (m.d === 'reject') {
      V.lastRejected = t;
      byId('rp-result').innerHTML =
        `<div class="result no" role="alert" style="margin-left:0"><b>Your reply could not be published because it may violate The Garden's Community Guidelines.</b> <span class="small">Reason (simulated): ${esc(m.why)} · <a href="#" data-act="go" data-arg="guidelines">Guidelines</a></span></div>`;
      return;
    }
    const o = findSeed(id);
    o.replies.push({
      id: uid(),
      a: me(),
      t,
      ts: Date.now(),
      to: V.replyTo || undefined,
      status: m.d === 'hold' ? 'held' : 'live',
    });
    byId('rp-text').value = '';
    V.replyTo = null;
    persist();
    render();
    toast(m.d === 'hold' ? 'Reply held for review (simulated)' : 'Reply posted');
  },
  shareRefl(f) {
    const t = byId('sh-refl').value.trim();
    if (!t) {
      setErr('sh-refl', 'Add a reflection, or use “Share to my Connections”.');
      return;
    }
    const m = moderate(t);
    if (m.d === 'reject') {
      setErr('sh-refl', 'This reflection may violate the Community Guidelines (simulated check).');
      return;
    }
    doShare(f.dataset.id, t);
  },
};
export const modals = {
  compose: () => {
    let b;
    b = `<h2 id="mt">${T.plant}</h2>${composer('c2')}`;
    return b;
  },
  edit: (m) => {
    let b;
    const s = findSeed(m.id);
    b = `<h2 id="mt">Edit Seed</h2>${composer('c3', { edit: s })}`;
    return b;
  },
  share: (m) => {
    let b;
    const o = findSeed(m.id);
    b = `<h2 id="mt">${T.share}</h2><p class="muted small">Your share keeps ${esc(profile(o.a).name)}'s name on the original Seed.</p><button class="opt" data-act="doShare" data-arg="${o.id}">${sv(ICON.SeedIcon)}<span><b>Share to my Connections</b><span>Share the original Seed as it is.</span></span></button><form data-form="shareRefl" data-id="${o.id}"><div class="field"><label for="sh-refl">Or add a personal reflection</label><textarea class="input" id="sh-refl" placeholder="Why did this Seed encourage you?"></textarea><div class="err" data-for="sh-refl"></div></div><button class="btn primary" type="submit">Share with reflection</button></form><div class="quote" style="margin-top:14px;cursor:default"><div class="shead"><b>${esc(profile(o.a).name)}</b><span class="un">@${esc(o.a)}</span></div><p class="stext">${esc(o.t)}</p></div>`;
    return b;
  },
};
