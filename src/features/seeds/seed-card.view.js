// The Seed card shown in feeds, profiles, search and Saved Seeds, with its action bar and menu.
import { scene } from '../../components/branding/illustrations.js';
import { ICON, ic, sv } from '../../components/icons/icons.js';
import { avatar } from '../../components/ui/ui.js';
import { ago, esc } from '../../lib/dom.js';
import { me, profile } from '../../lib/session.js';
import { V } from '../../lib/store.js';
import { mine } from '../../lib/user-data.js';
import { hasAmened, hasSaved, hasShared, orig } from './seeds.service.js';

/** Amen, Replies, Share a Seed and Save, in that order, for the original Seed `o`. */
export function seedActions(o) {
  const pop = (kind) => (V.pop === o.id + kind ? ' pop' : '');
  const sprout = V.pop === o.id + 'share' ? ' sprouting' : '';
  const amened = hasAmened(o.id);
  const shared = hasShared(o.id);
  const saved = hasSaved(o.id);
  return `<div class="acts">
 <button class="act amen${pop('amen')}" data-act="amen" data-arg="${o.id}" aria-pressed="${amened}" aria-label="Amen, ${o.amens} ${o.amens === 1 ? 'reaction' : 'reactions'}" title="Amen">${sv(ICON.PrayingHandsIcon)}<span>${o.amens}</span></button>
 <button class="act reply" data-act="openSeed" data-arg="${o.id}" aria-label="Replies, ${o.replies.length}" title="Replies">${sv(ICON.CloudReplyIcon)}<span>${o.replies.length}</span></button>
 <button class="act share${sprout}" data-act="share" data-arg="${o.id}" aria-pressed="${shared}" aria-label="${shared ? 'Undo share' : 'Share a Seed'}, ${o.sharesN} shares" title="${shared ? 'Undo share' : 'Share a Seed'}">${sv(ICON.SeedIcon)}<span>${o.sharesN}</span></button>
 <button class="act save${pop('save')}" data-act="save" data-arg="${o.id}" aria-pressed="${saved}" aria-label="${saved ? 'Remove from Saved Seeds' : 'Save Seed'}" title="${saved ? 'Saved' : 'Save Seed'}">${sv(ICON.SavedSeedIcon)}</button></div>`;
}

/** Text, Scripture reference and image of a Seed. */
export function seedInner(o) {
  return `${o.status === 'held' ? `<span class="tag warn pending">Held for review (simulated). Only you can see this.</span>` : ''}
 <p class="stext">${esc(o.t)}</p>${o.ref ? `<div><span class="sref">${ic('book')}${esc(o.ref)}</span></div>` : ''}
 ${o.img ? `<div class="simg">${o.img.svg ? scene(o.img.svg) : `<img src="${esc(o.img.src)}" alt="${esc(o.img.alt || 'Image attached to Seed')}">`}</div>` : ''}`;
}

/** A Seed, a plain share of one, or a share with a reflection. */
export function seedCard(s, { main = false } = {}) {
  const o = orig(s);
  if (!o) return '';
  if (s.share && !s.share.refl) {
    return `<div style="position:relative"><div class="sharedby" style="padding:12px 18px 0;margin:0">${sv(ICON.SeedIcon)} ${s.a === me() ? 'You' : esc(profile(s.a).name)} shared</div>${seedCard(o)}</div>`;
  }
  const author = s.share ? s.a : o.a;
  const P = profile(author);
  const body = s.share
    ? `<p class="stext">${esc(s.share.refl)}</p><div class="quote" data-act="openSeed" data-arg="${o.id}" role="link" tabindex="0" aria-label="Open shared Seed by ${esc(profile(o.a).name)}"><div class="shead"><b>${esc(profile(o.a).name)}</b><span class="un">@${esc(o.a)}</span><span class="tm">· ${ago(o.ts)}</span></div>${seedInner(o)}</div>`
    : seedInner(o);
  return `<article class="seed${main ? ' main' : ''}" style="position:relative" aria-label="Seed by ${esc(P.name)}">${avatar(author)}<div class="body">
 <div class="shead"><button class="nm" data-act="profile" data-arg="${esc(author)}">${esc(P.name)}</button><span class="un">@${esc(author)}</span><span class="tm">· <time datetime="${new Date(s.ts).toISOString()}">${ago(s.ts)}</time></span>${s.share ? '<span class="tag">Shared with reflection</span>' : `<span class="tag">${esc(o.cat)}</span>`}${o.edited && !s.share ? '<span class="tiny muted">edited</span>' : ''}
 <button class="iconbtn more" data-act="menu" data-arg="${s.id}" aria-label="More options" aria-haspopup="menu" aria-expanded="${V.menu === s.id}">${ic('more')}</button></div>
 ${body}${seedActions(o)}</div>
 ${V.menu === s.id ? seedMenu(s, author === me()) : ''}</article>`;
}

/** Edit and delete for your own Seeds; follow, mute, block and report for others'. */
function seedMenu(s, own) {
  const a = s.a;
  if (own) {
    return `<div class="menu" role="menu">${!s.share ? `<button role="menuitem" data-act="editSeed" data-arg="${s.id}">${ic('edit')}Edit Seed</button>` : ''}<button role="menuitem" class="danger" data-act="delSeed" data-arg="${s.id}">${ic('trash')}${s.share ? 'Remove share' : 'Delete Seed'}</button></div>`;
  }
  return `<div class="menu" role="menu"><button role="menuitem" data-act="follow" data-arg="${esc(a)}">${ic('user')}${mine().follows.includes(a) ? 'Unfollow' : 'Follow'} @${esc(a)}</button><button role="menuitem" data-act="mute" data-arg="${esc(a)}">${ic('mute')}Mute @${esc(a)}</button><button role="menuitem" data-act="block" data-arg="${esc(a)}">${ic('block')}Block @${esc(a)}</button><button role="menuitem" class="danger" data-act="report" data-arg="${s.id}">${ic('flag')}Report Seed</button></div>`;
}
