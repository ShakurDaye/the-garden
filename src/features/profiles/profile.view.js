import { mine, userData } from '../../lib/user-data.js';
import { go, openModal, render } from '../../app/runtime.js';
import { coverSVG } from '../../components/branding/illustrations.js';
import { ICON, ic, sv } from '../../components/icons/icons.js';
import { avatar, emptyState, gate, phead, setErr, toast } from '../../components/ui/ui.js';
import { T } from '../../config/branding.js';
import { VTEXT } from '../../content/scripture.js';
import { seedCard } from '../seeds/seed-card.view.js';
import { byId, esc } from '../../lib/dom.js';
import { initials, journeyName, me, profile } from '../../lib/session.js';
import { S, V, persist } from '../../lib/store.js';
import { validRef } from '../../lib/validation.js';

export function profilePage() {
  const u = V.arg || me();
  if (!u) return phead('Profile') + gate('your profile');
  const P = profile(u);
  const own = u === me();
  if (!own && P.missing)
    return (
      phead('Profile', true) +
      emptyState('user', 'Account not found.', 'This account doesn’t exist or is no longer available.')
    );
  const fol = mine().follows.includes(u);
  const ownSeeds = S.seeds.filter((s) => s.a === u && !s.share && (s.status === 'live' || own));
  const shared = S.seeds.filter((s) => s.a === u && s.share);
  // Real counts: whom this person follows, and how many registered accounts follow them.
  const conns = own ? mine().follows : S.accounts[u] ? userData(u).follows : [];
  const followers = Object.keys(S.accounts).filter(
    (x) => x !== u && (S.userData?.[x]?.follows || []).includes(u),
  ).length;
  const blocked = mine().blocked.includes(u);
  return (
    phead(esc(P.name), !own) +
    `<div class="cover">${coverSVG(P.color, P.cover || '#A6B59A')}</div><div class="pinfo">
 <span class="avatar lg" style="background:${P.color}" aria-hidden="true">${esc(initials(P.name))}</span>
 <div class="pactions">${own ? `<button class="btn sm" data-act="editProfile">${ic('edit')}Edit Profile</button>` : `<button class="btn sm ${fol ? '' : 'primary'}" data-act="follow" data-arg="${u}">${fol ? 'Unfollow' : 'Follow'}</button><button class="iconbtn" data-act="menu" data-arg="p:${u}" aria-label="More options for @${u}" aria-haspopup="menu">${ic('more')}</button>`}</div>
 ${V.menu === 'p:' + u ? `<div class="menu" role="menu" style="top:56px"><button role="menuitem" data-act="mute" data-arg="${u}">${ic('mute')}${mine().muted.includes(u) ? 'Unmute' : 'Mute'}</button><button role="menuitem" data-act="block" data-arg="${u}">${ic('block')}${blocked ? 'Unblock' : 'Block'}</button><button role="menuitem" class="danger" data-act="reportUser" data-arg="${u}">${ic('flag')}Report @${u}</button></div>` : ''}
 <h1>${esc(P.name)}</h1><p class="muted" style="margin:0 0 8px">@${esc(u)}${P.journey && (own ? mine().privacy.showJourney : true) ? ` · <span class="tag ${P.journey === 'new' ? '' : 'gold'}">${journeyName(P.journey)}</span>` : ''}</p>
 ${P.bio ? `<p>${esc(P.bio)}</p>` : own ? '<p class="muted">Add a short bio so others can get to know you.</p>' : ''}
 ${P.verse ? `<div class="vq" style="font-size:18px">${esc(VTEXT[P.verse] || '')}<cite>Favorite verse · ${esc(P.verse)}${VTEXT[P.verse] ? ' · KJV' : ''}</cite></div>` : ''}
 ${P.testimony ? `<details class="faq" style="margin:10px 0"><summary>Testimony</summary><div>${esc(P.testimony)}</div></details>` : ''}
 <p class="small"><b>${followers}</b> <span class="muted">${followers === 1 ? 'follower' : 'followers'}</span> · <b>${conns.length}</b> <span class="muted">following</span></p></div>
 ${
   blocked
     ? '<div class="empty"><p>You have blocked this account. Their Seeds are hidden.</p></div>'
     : `<div class="tabs" role="tablist">${[
         ['seeds', 'Seeds'],
         ['shared', 'Shared Seeds'],
         ['conn', T.followers],
       ]
         .map(
           ([k, l]) =>
             `<button role="tab" aria-selected="${V.ptab === k}" data-act="ptab" data-arg="${k}">${l}</button>`,
         )
         .join('')}</div>
 ${
   V.ptab === 'seeds'
     ? ownSeeds.length
       ? ownSeeds
           .sort((a, b) => b.ts - a.ts)
           .map((s) => seedCard(s))
           .join('')
       : `<div class="empty">${sv(ICON.SeedIcon)}<p>No Seeds planted yet.</p></div>`
     : V.ptab === 'shared'
       ? shared.length
         ? shared.map((s) => seedCard(s)).join('')
         : `<div class="empty"><p>No shared Seeds yet.</p></div>`
       : conns
           .map(
             (c) =>
               `<div class="circle">${avatar(c)}<div style="flex:1"><b>${esc(profile(c).name)}</b> <span class="small muted">@${esc(c)}</span></div></div>`,
           )
           .join('') ||
         emptyState('user', 'Start growing your community.', 'Connect with other believers as The Garden grows.')
 }`
 }
 ${own ? `<p class="note" style="margin-top:14px">${ic('lock')} Your ${T.journal}, ${T.saved} and account details are never shown on your public profile.</p>` : ''}`
  );
}
export const actions = {
  profile: (u) => {
    V.ptab = 'seeds';
    go('profile', u);
  },
  ptab: (k) => {
    V.ptab = k;
    render();
  },
  editProfile: () => openModal({ type: 'profileEdit' }),
};
export const forms = {
  profile() {
    const g = (i) => byId(i).value.trim();
    if (!g('pe-first')) {
      setErr('pe-first', 'First name is required.');
      return;
    }
    const v = g('pe-verse');
    if (v && !validRef(v)) {
      setErr('pe-verse', 'Use a valid reference, like Psalm 46:10.');
      return;
    }
    Object.assign(S.user, {
      first: g('pe-first'),
      last: g('pe-last'),
      bio: g('pe-bio'),
      verse: v,
      testimony: g('pe-test'),
      cover: byId('pe-cover').value,
    });
    if (S.accounts[S.user.username]) Object.assign(S.accounts[S.user.username], S.user);
    V.modal = null;
    persist();
    render();
    toast('Profile updated');
  },
};
export const modals = {
  profileEdit: () => {
    let b;
    const u = S.user;
    b = `<h2 id="mt">Edit profile</h2><form data-form="profile"><div class="grid2" style="gap:0 12px"><div class="field"><label for="pe-first">First name</label><input class="input" id="pe-first" value="${esc(u.first)}"><div class="err" data-for="pe-first"></div></div><div class="field"><label for="pe-last">Last name</label><input class="input" id="pe-last" value="${esc(u.last)}"></div></div><div class="field"><label for="pe-bio">Bio</label><textarea class="input" id="pe-bio" maxlength="200">${esc(u.bio || '')}</textarea></div><div class="field"><label for="pe-verse">Favorite Bible verse (reference)</label><input class="input" id="pe-verse" value="${esc(u.verse || '')}" placeholder="e.g. Psalm 46:10"><div class="err" data-for="pe-verse"></div></div><div class="field"><label for="pe-test">Testimony (optional)</label><textarea class="input" id="pe-test">${esc(u.testimony || '')}</textarea></div><div class="field"><label for="pe-cover">Cover color</label><select class="input" id="pe-cover">${[
      ['#A6B59A', 'Sage'],
      ['#D9C496', 'Gold'],
      ['#49654B', 'Forest'],
    ]
      .map(([v, n]) => `<option value="${v}" ${u.cover === v ? 'selected' : ''}>${n}</option>`)
      .join(
        '',
      )}</select></div><p class="tiny muted">Profile and cover photo uploads arrive with secure media storage. Profile text passes moderation in production.</p><button class="btn primary" type="submit">Save profile</button></form>`;
    return b;
  },
};
