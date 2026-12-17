import { mine } from '../../lib/user-data.js';
import { openModal, render } from '../../app/runtime.js';
import { ic } from '../../components/icons/icons.js';
import { gate, phead, setErr, toast, emptyState } from '../../components/ui/ui.js';
import { T } from '../../config/branding.js';
import { byId, esc, uid } from '../../lib/dom.js';
import { S, V, persist } from '../../lib/store.js';

export function prayer() {
  if (!S.user) return phead(T.journal) + gate('your ' + T.journal);
  const q = V.closetQ.toLowerCase();
  const kinds = ['All', 'Prayer', 'Reflection', 'Scripture', 'Study', 'Answered'];
  const L = mine()
    .prayers.filter(
      (p) =>
        (V.closetFilter === 'All' || p.kind === V.closetFilter || (V.closetFilter === 'Answered' && p.answered)) &&
        (!q || (p.title + p.body).toLowerCase().includes(q)),
    )
    .sort((a, b) => b.ts - a.ts);
  return (
    phead(T.journal) +
    `<div class="lock">${ic('lock')}Private by default. Entries here are never shown publicly or used for feed recommendations.</div>
 <form class="sect" data-form="prayer" style="padding-top:0" novalidate><div class="card"><h2>New entry</h2><div class="grid2" style="gap:0 12px"><div class="field"><label for="pc-title">Title</label><input class="input" id="pc-title" placeholder="e.g. Peace for this week"><div class="err" data-for="pc-title"></div></div><div class="field"><label for="pc-kind">Type</label><select class="input" id="pc-kind">${kinds
   .slice(1)
   .filter((k) => k !== 'Answered' && k !== 'Study')
   .map((k) => `<option>${k}</option>`)
   .join('')}</select></div></div>
 <div class="field"><label for="pc-body">Your prayer or reflection</label><textarea class="input" id="pc-body" placeholder="Pour out your heart to God…"></textarea><div class="err" data-for="pc-body"></div></div><button class="btn primary" type="submit">${ic('lock')}Save privately</button></div></form>
 <div class="sect" style="padding-top:0"><label class="sr" for="pc-q">Search entries</label><input class="input" id="pc-q" type="search" placeholder="Search your entries" value="${esc(V.closetQ)}" data-input="closetSearch"></div>
 <div class="filters" role="toolbar" aria-label="Entry types" style="border-top:1px solid var(--line)">${kinds.map((k) => `<button class="chip" data-act="closetFilter" data-arg="${k}" aria-pressed="${V.closetFilter === k}">${k}</button>`).join('')}</div>
 <div id="closetlist">${L.length ? L.map((p) => `<div class="entry"><div class="row between"><h3>${esc(p.title)}</h3><span class="tag ${p.answered ? 'gold' : ''}">${p.answered ? 'Answered' : esc(p.kind)}</span></div><p style="white-space:pre-wrap;margin:4px 0 6px">${esc(p.body)}</p><div class="row"><span class="tiny muted">${new Date(p.ts).toLocaleDateString()}</span>${p.answered ? '' : `<button class="btn sm ghost" data-act="answered" data-arg="${p.id}">${ic('check')}Mark answered</button>`}<button class="btn sm ghost danger" data-act="delPrayer" data-arg="${p.id}">${ic('trash')}Delete</button></div></div>`).join('') : mine().prayers.length ? '<div class="empty"><p>No entries match.</p></div>' : emptyState('closet', 'Your Prayer Closet.', 'Begin documenting your prayers and time with God.')}</div>`
  );
}
export const actions = {
  closetFilter: (k) => {
    V.closetFilter = k;
    render();
  },
  answered: (id) => {
    const p = mine().prayers.find((x) => x.id === id);
    p.answered = true;
    persist();
    toast('Praise God! Marked as answered.');
    render();
  },
  delPrayer: (id) =>
    openModal({
      type: 'confirm',
      title: 'Delete entry?',
      text: 'This private entry will be permanently deleted. This cannot be undone.',
      ok: 'Delete',
      danger: 1,
      act: 'doDelPrayer',
      arg: id,
    }),
  doDelPrayer: (id) => {
    mine().prayers = mine().prayers.filter((p) => p.id !== id);
    V.modal = null;
    persist();
    render();
  },
};
export const forms = {
  prayer() {
    const t = byId('pc-title').value.trim(),
      b = byId('pc-body').value.trim();
    setErr('pc-title', t ? '' : 'Give your entry a title.');
    setErr('pc-body', b ? '' : 'Write your prayer or reflection.');
    if (!t || !b) return;
    mine().prayers.push({ id: uid(), kind: byId('pc-kind').value, title: t, body: b, ts: Date.now(), answered: false });
    byId('pc-title').value = '';
    byId('pc-body').value = '';
    persist();
    render();
    toast('Saved privately');
  },
};

export const inputs = {
  closetSearch: (t) => {
    V.closetQ = t.value;
    const tmp = document.createElement('div');
    tmp.innerHTML = prayer();
    byId('closetlist').replaceWith(tmp.querySelector('#closetlist'));
  },
};
