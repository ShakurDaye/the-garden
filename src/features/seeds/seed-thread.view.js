// A Seed's page: the Seed, the reply composer and its Replies (Cloud).
import { go, pushHist, render } from '../../app/runtime.js';
import { ICON, sv } from '../../components/icons/icons.js';
import { avatar, busy, phead, setErr, toast } from '../../components/ui/ui.js';
import { attempt } from '../../components/ui/service-call.js';
import { CONFIG, T } from '../../config/branding.js';
import { ago, byId, esc, sleep } from '../../lib/dom.js';
import { me, profile } from '../../lib/session.js';
import { S, V } from '../../lib/store.js';
import { mine } from '../../lib/user-data.js';
import { canPost, moderate } from '../moderation/moderation.service.js';
import { seedCard } from './seed-card.view.js';
import { addReply, findSeed, orig, replyInputError } from './seeds.service.js';

const REPLY_MODERATION_DELAY_MS = 700;

function replyComposer(o) {
  if (!S.user)
    return `<div class="composer"><button class="btn primary" data-act="go" data-arg="register">Create an account to reply</button></div>`;
  if (!canPost())
    return `<div class="composer"><div class="result no" style="margin:0">Replying is unavailable while your account is ${esc(mine().accountStatus.toLowerCase())}.</div></div>`;
  const to = V.replyTo || o.a;
  return `<form class="composer" data-form="reply" data-seed="${o.id}" novalidate><p class="replying">Replying to <b>@${esc(to)}</b>${V.replyTo ? ` <a href="#" data-act="replyTo" data-arg="">(reply to the Seed instead)</a>` : ''}</p><div class="cmp-row">${avatar(me())}<label class="sr" for="rp-text">Write a reply</label><textarea class="input" id="rp-text" placeholder="Write a gracious reply…" data-count="rp"></textarea></div><div class="err cmp-sub" data-for="rp-text"></div><div class="cmp-bar"><span class="count" id="rp-count">0 / ${CONFIG.charLimit}</span><button class="btn primary" type="submit" id="rp-btn">Reply</button></div><div id="rp-result"></div></form>`;
}

function replyItem(r) {
  return `<article class="seed reply-item">${avatar(r.a, 'sm')}<div class="body"><div class="shead"><button class="nm" data-act="profile" data-arg="${esc(r.a)}">${esc(profile(r.a).name)}</button><span class="un">@${esc(r.a)}</span><span class="tm">· ${ago(r.ts)}</span>${r.status === 'held' ? '<span class="tag warn">Held for review (simulated)</span>' : ''}</div>${r.to ? `<p class="replying" style="margin:2px 0 0">Replying to @${esc(r.to)}</p>` : ''}<p class="stext">${esc(r.t)}</p><button class="act reply" data-act="replyTo" data-arg="${esc(r.a)}" aria-label="Reply to ${esc(profile(r.a).name)}">${sv(ICON.CloudReplyIcon)}<span>Reply</span></button></div></article>`;
}

export function seedPage() {
  const s = findSeed(V.arg);
  const o = s && orig(s);
  if (!o) return phead('Seed', 1) + '<div class="empty"><p>This Seed is no longer available.</p></div>';
  const { blocked, muted } = mine();
  const replies = o.replies.filter((r) => !blocked.includes(r.a) && !muted.includes(r.a));
  return `${phead(T.replies, 1)}<div class="thread">${seedCard(o, { main: true })}
 ${replyComposer(o)}
 ${replies.length ? replies.map(replyItem).join('') : `<div class="empty">${sv(ICON.CloudReplyIcon)}<p>No replies yet. Offer the first word of encouragement.</p></div>`}</div>`;
}

export const actions = {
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
};

export const forms = {
  async reply(f) {
    const id = f.dataset.seed;
    const t = byId('rp-text').value.trim();
    const error = replyInputError(t);
    setErr('rp-text', error);
    if (error) return;
    const btn = byId('rp-btn');
    busy(btn, 1, 'Checking…');
    await sleep(REPLY_MODERATION_DELAY_MS);
    busy(btn, 0);
    const m = moderate(t);
    if (m.d === 'reject') {
      V.lastRejected = t;
      byId('rp-result').innerHTML =
        `<div class="result no" role="alert" style="margin-left:0"><b>Your reply could not be published because it may violate The Garden's Community Guidelines.</b> <span class="small">Reason (simulated): ${esc(m.why)} · <a href="#" data-act="go" data-arg="guidelines">Guidelines</a></span></div>`;
      return;
    }
    const status = m.d === 'hold' ? 'held' : 'live';
    if (!attempt(() => addReply(S.user, id, { t, to: V.replyTo || undefined, status }), { reply: 'rp-text' }).ok)
      return;
    byId('rp-text').value = '';
    V.replyTo = null;
    render();
    toast(status === 'held' ? 'Reply held for review (simulated)' : 'Reply posted');
  },
};
