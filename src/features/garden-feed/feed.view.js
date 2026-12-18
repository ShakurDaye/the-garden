import { mine } from '../../lib/user-data.js';
import { render } from '../../app/runtime.js';
import { ICON, ic, sv } from '../../components/icons/icons.js';
import { avatar, emptyState, phead } from '../../components/ui/ui.js';
import { CONFIG, T } from '../../config/branding.js';
import { votd } from '../../content/scripture.js';
import { composer } from '../seeds/composer.view.js';
import { seedCard } from '../seeds/seed-card.view.js';
import { liveSeeds, orig } from '../seeds/seeds.service.js';
import { H, byId, esc } from '../../lib/dom.js';
import { me, otherAccounts, profile } from '../../lib/session.js';
import { S, V } from '../../lib/store.js';
import { canPost } from '../moderation/moderation.service.js';

export function votdMini() {
  const v = votd();
  return `<section class="votd-mini" aria-label="Scripture of the day"><span class="votd-label">${ic('sun')}Scripture of the day</span><p class="serif" style="margin:8px 0">“${esc(v.t)}”</p><span class="verse-ref">${esc(v.ref)}</span> <span style="opacity:.75;font-size:14px">· KJV</span> <button class="btn sm" style="float:right;background:transparent;color:#F5F2E8;border-color:rgba(245,242,232,.35)" data-act="saveVerse" data-arg="${esc(v.ref)}">${mine().savedVerses.includes(v.ref) ? 'Saved' : 'Save verse'}</button></section>`;
}
export function feedList(list) {
  if (!list.length) {
    if (!liveSeeds().length) {
      const canPlant = !!S.user && canPost(S.user);
      return emptyState(
        'sprout',
        'Welcome to The Garden',
        'Every garden begins with a seed. Be the first to share encouragement, Scripture, or a testimony.',
        canPlant ? `<button class="btn primary" data-act="compose">${sv(ICON.SeedIcon)}Plant a Seed</button>` : '',
      );
    }
    return emptyState(
      'sprout',
      'No Seeds here yet.',
      V.filter === 'following'
        ? 'Seeds from the people you follow will appear here.'
        : 'No Seeds have been planted in this category yet.',
    );
  }
  return list.map((s) => seedCard(s)).join('');
}
export function filtered() {
  let L = liveSeeds();
  const f = V.filter;
  if (f === 'following')
    return L.filter((s) => mine().follows.includes(s.a) || s.a === me()).sort((a, b) => b.ts - a.ts);
  if (f !== 'foryou') return L.filter((s) => !s.share && s.cat === f).sort((a, b) => b.ts - a.ts);
  const sc = (s) => {
    const o = orig(s) || s;
    return (
      (s.a === me() && Date.now() - s.ts < 36e5 ? 1e6 : 0) +
      Math.log10(o.amens + 1) * 6 +
      o.replies.length * 0.5 -
      ((Date.now() - s.ts) / H) * 0.35
    );
  };
  return L.sort((a, b) => sc(b) - sc(a));
}
export function feed() {
  return (
    phead(T.feed) +
    votdMini() +
    `<div class="filters" role="toolbar" aria-label="Feed filters">${CONFIG.filters.map(([k, l]) => `<button class="chip" data-act="filter" data-arg="${esc(k)}" aria-pressed="${V.filter === k}">${l}</button>`).join('')}</div>` +
    (V.filter === 'following'
      ? '<p class="tiny muted" style="padding:8px 18px 0;margin:0">Newest first from your Connections.</p>'
      : '') +
    composer('c1') +
    `<div id="feedlist">${V.loading ? '<div class="sect">' + '<div class="skel"></div>'.repeat(6) + '</div>' : feedList(filtered())}</div>`
  );
}
export function explore() {
  const q = V.q.trim().toLowerCase();
  const people = otherAccounts().filter(
    (u) => !q || u.toLowerCase().includes(q) || profile(u).name.toLowerCase().includes(q),
  );
  const seeds = q
    ? liveSeeds().filter(
        (s) =>
          !s.share &&
          (s.t.toLowerCase().includes(q) || (s.ref || '').toLowerCase().includes(q) || s.cat.toLowerCase().includes(q)),
      )
    : liveSeeds()
        .filter((s) => !s.share)
        .sort((a, b) => b.amens - a.amens)
        .slice(0, 4);
  return (
    phead('Explore') +
    `<div class="sect" style="padding-bottom:6px"><label class="sr" for="q">Search The Garden</label><input class="input" id="q" type="search" placeholder="Search Seeds, people, Scripture…" value="${esc(V.q)}" data-input="exploreSearch"></div>
 <div id="exres"><div class="sec-h"><h2>${q ? 'Seeds' : T.trending}</h2></div>${seeds.length ? seeds.map((s) => seedCard(s)).join('') : q ? '<div class="empty"><p>No Seeds match your search.</p></div>' : emptyState('sprout', 'No Seeds yet.', 'Seeds that members plant will appear here.')}
 <div class="sec-h"><h2>People</h2></div>${people.length ? '' : q ? '<div class="empty"><p>No people match your search.</p></div>' : emptyState('user', 'Start growing your community.', 'Connect with other believers as The Garden grows.')}${people.map((u) => `<div class="circle">${avatar(u)}<div style="flex:1"><b>${esc(profile(u).name)}</b> <span class="muted small">@${esc(u)}</span><p class="small muted" style="margin:0">${esc(profile(u).bio)}</p></div><button class="btn sm ${mine().follows.includes(u) ? '' : 'primary'}" data-act="follow" data-arg="${u}">${mine().follows.includes(u) ? 'Following' : 'Follow'}</button></div>`).join('') || '<div class="empty"><p>No people match.</p></div>'}</div>`
  );
}
export const actions = {
  filter: (f) => {
    V.filter = f;
    V.loading = true;
    render();
    setTimeout(() => {
      V.loading = false;
      const fl = byId('feedlist');
      if (fl) fl.innerHTML = feedList(filtered());
    }, 350);
  },
};

export const inputs = {
  /** Update search results without re-rendering the search box. */
  exploreSearch: (t) => {
    V.q = t.value;
    const tmp = document.createElement('div');
    tmp.innerHTML = explore();
    byId('exres').replaceWith(tmp.querySelector('#exres'));
  },
};
