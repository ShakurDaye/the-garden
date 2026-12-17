import { mine } from '../../lib/user-data.js';
import { go, needAccount, render } from '../../app/runtime.js';
import { ic } from '../../components/icons/icons.js';
import { phead, setErr, toast } from '../../components/ui/ui.js';
import { T } from '../../config/branding.js';
import { BOOKSTUDY, LESSONS, PLANS, TOPICS } from '../../content/platform-content.js';
import { allCircles } from '../fellowship-circles/circles.view.js';
import { VTEXT } from '../../content/scripture.js';
import { byId, esc, uid } from '../../lib/dom.js';
import { S, V, persist } from '../../lib/store.js';
import { validRef } from '../../lib/validation.js';

export function planTile(p) {
  const d = mine().plans[p.id] || 0;
  return `<div class="card"><b>${p.n}</b><p class="small muted" style="margin:2px 0 10px">${p.d} days · Day ${Math.min(d + 1, p.d)}${d >= p.d ? ' · Complete' : ''}</p><div class="plan"><div class="bar" role="img" aria-label="${d} of ${p.d} days read"><i style="width:${(d / p.d) * 100}%"></i></div><button class="btn sm" data-act="planDay" data-arg="${p.id}" ${d >= p.d ? 'disabled' : ''}>Mark today read</button></div></div>`;
}
export function study() {
  const words = VTEXT['Psalm 119:105'].split(' ');
  return (
    phead('Bible Study') +
    `<div class="sect stack">
 <div class="card"><h2>SOAP Bible study</h2><p class="small muted">Scripture, Observation, Application, Prayer. Entries save privately to your ${T.journal}.</p>
 <form data-form="soap"><div class="field"><label for="soap-s">Scripture</label><input class="input" id="soap-s" placeholder="e.g. John 15:5"></div><div class="err" data-for="soap-s"></div>
 <div class="field"><label for="soap-o">Observation</label><textarea class="input" id="soap-o" placeholder="What does the passage say?"></textarea></div>
 <div class="field"><label for="soap-a">Application</label><textarea class="input" id="soap-a" placeholder="How does it apply to my life today?"></textarea></div>
 <div class="field"><label for="soap-p">Prayer</label><textarea class="input" id="soap-p" placeholder="Respond to God in prayer."></textarea></div>
 <button class="btn primary" type="submit">${ic('lock')}Save to ${T.journal}</button></form></div>
 <div class="card memo"><h2>Scripture memorization</h2><p class="small muted">Hide words step by step and recite from memory.</p><p class="serif" style="font-size:24px;line-height:1.4">${words.map((w, i) => `<span class="w ${V.memo && (V.memo === 2 || i % 2 === 1) ? 'hid' : ''}">${esc(w)}</span>`).join(' ')}</p><p class="small"><b>Psalm 119:105</b> · KJV</p><div class="row" role="group" aria-label="Memorization level">${['Show all', 'Hide some', 'Hide all'].map((l, i) => `<button class="chip" data-act="memo" data-arg="${i}" aria-pressed="${V.memo === i}">${l}</button>`).join('')}</div></div>
 <div class="card"><h2>Studies by topic</h2><div class="chipset">${TOPICS.map((t) => `<button class="chip" data-act="placeholder" data-arg="${t} study">${t}</button>`).join('')}</div>
 <h2 style="margin-top:18px">Studies by book</h2><div class="chipset">${BOOKSTUDY.map((t) => `<button class="chip" data-act="placeholder" data-arg="${t} study">${t}</button>`).join('')}</div></div>
 <div class="card"><h2>Group Bible studies</h2>${
   allCircles()
     .filter((c) => /study/i.test(c.kind || ''))
     .map(
       (c) =>
         `<div class="ritem"><div class="grow"><b>${esc(c.name)}</b><span>${esc(c.about || '')}</span></div><button class="btn sm" data-act="openCircle" data-arg="${esc(c.id)}">View</button></div>`,
     )
     .join('') ||
   '<p class="small muted" style="margin:0">No group Bible studies yet. They will appear here when a Fellowship Circle starts one.</p>'
 }</div>
 <div class="card"><h2>Reading plans</h2><div class="stack">${[...PLANS.disciple, ...PLANS.new].map(planTile).join('')}</div></div>
 <p class="note" style="margin:0">Placeholder: full study libraries and Bible text browsing will connect to a licensed or public-domain Bible source.</p></div>`
  );
}
export function lesson() {
  const l = LESSONS.find((x) => x.id === V.arg);
  if (!l) return phead('Lesson', 1) + '<div class="empty">Lesson not found.</div>';
  if (S.user && !mine().lessonsSeen.includes(l.id)) {
    mine().lessonsSeen.push(l.id);
    persist();
  }
  const i = LESSONS.indexOf(l),
    nx = LESSONS[i + 1];
  return (
    phead(l.t, 1) +
    `<div class="sect"><div class="card"><h2 class="serif" style="font-size:30px">${l.t}</h2><p>${esc(l.s)}</p>${l.v.map(([r, t]) => `<div class="vq">${esc(t)}<cite>${r} · KJV</cite></div>`).join('')}
 <div class="field" style="margin-top:16px"><label for="lesson-note">A question or thought to bring to God</label><textarea class="input" id="lesson-note" placeholder="Write anything. This stays private."></textarea></div>
 <div class="row"><button class="btn primary" data-act="lessonNote" data-arg="${l.id}">${ic('lock')}Save to ${T.journal}</button>${nx ? `<button class="btn" data-act="lesson" data-arg="${nx.id}">Next: ${nx.t}</button>` : ''}</div>
 <p class="tiny muted" style="margin-top:12px">Placeholder lesson summary for the preview. Full lessons are in development.</p></div></div>`
  );
}
export const actions = {
  lesson: (id) => go('lesson', id),
  lessonNote: (id) => {
    if (needAccount('save private notes')) return;
    const t = byId('lesson-note').value.trim();
    if (!t) {
      toast('Write a note first.');
      return;
    }
    mine().prayers.push({
      id: uid(),
      kind: 'Reflection',
      title: 'Notes: ' + LESSONS.find((l) => l.id === id).t,
      body: t,
      ts: Date.now(),
    });
    byId('lesson-note').value = '';
    persist();
    toast(`Saved privately to your ${T.journal}`);
  },
  planDay: (id) => {
    if (needAccount('track reading plans')) return;
    mine().plans[id] = (mine().plans[id] || 0) + 1;
    persist();
    toast('Marked as read. Keep going at your own pace.');
    render();
  },
  memo: (i) => {
    V.memo = +i;
    render();
  },
  placeholder: (t) => toast(`${t}: in development (placeholder)`),
};
export const forms = {
  soap() {
    const s = byId('soap-s').value.trim();
    if (!s || !validRef(s)) {
      setErr('soap-s', 'Enter a valid Scripture reference, like John 15:5.');
      return;
    }
    setErr('soap-s', '');
    if (needAccount('save studies')) return;
    const g = (i) => byId(i).value.trim();
    mine().prayers.push({
      id: uid(),
      kind: 'Study',
      title: 'SOAP: ' + s,
      body: `Observation: ${g('soap-o') || '—'}\nApplication: ${g('soap-a') || '—'}\nPrayer: ${g('soap-p') || '—'}`,
      ts: Date.now(),
    });
    ['soap-s', 'soap-o', 'soap-a', 'soap-p'].forEach((i) => (byId(i).value = ''));
    persist();
    toast(`Study saved to your ${T.journal}`);
  },
};
