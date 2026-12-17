import { mine } from '../../lib/user-data.js';
import { needAccount, render } from '../../app/runtime.js';
import { ICON, ic, sv } from '../../components/icons/icons.js';
import { phead } from '../../components/ui/ui.js';
import { CONFIG, T } from '../../config/branding.js';
import { DEVOS, ENC, FAQ, LESSONS, PLANS } from '../../content/demo-data.js';
import { VTEXT, dayIdx } from '../../content/scripture.js';
import { planTile } from '../bible-study/study.view.js';
import { devo } from '../devotionals/devotionals.view.js';
import { votdMini } from '../garden-feed/feed.view.js';
import { byId, esc, uid } from '../../lib/dom.js';
import { journeyName } from '../../lib/session.js';
import { S, V, persist } from '../../lib/store.js';

export function home() {
  const j = S.user?.journey || V.pending || 'new';
  const name = S.user?.first;
  const greet = `<div class="welcome"><p class="votd-label" style="margin:0">${journeyName(j)} · ${j === 'new' ? CONFIG.journeys.new.tag : CONFIG.journeys.disciple.tag}</p><h1>${name ? `Welcome, ${esc(name)}.` : 'Welcome to The Garden.'}</h1><p class="muted">${j === 'new' ? 'We are so glad you are here. Take your time; there is no rush and no score.' : 'Grow deeper today: in the Word, in prayer, and with one another.'}</p>${!S.user ? `<div class="row"><button class="btn primary" data-act="go" data-arg="register">Create my account</button><span class="small muted">You are exploring as a guest.</span></div>` : ''}</div>`;
  return phead('Home') + greet + votdMini() + (j === 'new' ? homeNew() : homeDisc());
}
export function homeNew() {
  const seen = mine().lessonsSeen;
  return `
 <div class="sec-h"><h2>My Journey With Christ</h2></div>
 <p class="note">Take these at your own pace. Your relationship with God rests on His grace, not on finishing lessons. The leaf marks are only bookmarks so you can find your place.</p>
 <ol class="path">${LESSONS.map((l) => `<li class="${seen.includes(l.id) ? 'seen' : ''}"><span class="dot" aria-hidden="true">${seen.includes(l.id) ? ic('sprout') : ic('book')}</span><button class="plink" data-act="lesson" data-arg="${l.id}"><b>${l.t}</b><span>${esc(l.s.split('. ')[0])}.${seen.includes(l.id) ? ' · Read' : ''}</span></button></li>`).join('')}</ol>
 <div class="sec-h"><h2>Beginner reading plans</h2></div><div class="dgrid">${PLANS.new.map(planTile).join('')}</div>
 ${dailyEncouragement()}
 <div class="sec-h"><h2>Frequently asked questions</h2></div>${FAQ.map(([q, a]) => `<details class="faq"><summary>${q}</summary><div>${esc(a)}</div></details>`).join('')}
 <div class="dgrid" style="margin-top:14px"><button class="tile" data-act="go" data-arg="feed">${sv(ICON.SeedIcon)}<b>Visit the ${T.feed}</b><span>See what believers are sharing today.</span></button><button class="tile" data-act="openCircle" data-arg="c3">${ic('circles')}<b>Join New Roots</b><span>A ${T.groups.slice(0, -1)} for new believers to ask anything.</span></button></div>
 <p class="note">Placeholder: the full New Believer journey (lesson pages, videos, church finder) is still being designed.</p>`;
}
/** Daily encouragement card, shown on both dashboards (it used to live in the right sidebar). */
export const dailyEncouragement = () =>
  `<div class="sec-h"><h2>Daily encouragement</h2></div><div class="dgrid"><div class="card"><p class="serif" style="font-size:21px;line-height:1.35;margin:0">${esc(ENC[dayIdx() % ENC.length])}</p></div></div>`;

export function homeDisc() {
  const dv = DEVOS[dayIdx() % DEVOS.length];
  return `
 ${dailyEncouragement()}
 <div class="sec-h"><h2>Today’s devotional</h2><a href="#" data-act="go" data-arg="devotionals" class="small">All devotionals</a></div>
 <div class="dgrid"><div class="card">${devo(dv, true)}</div></div>
 <div class="sec-h"><h2>Grow in the Word</h2></div>
 <div class="dgrid">${[
   ['study', 'study', 'Individual Bible studies', 'SOAP method, topics and books'],
   ['circles', 'circles', 'Group Bible studies', 'Romans Road Study meets Thursdays'],
   ['prayer', 'closet', T.journal, 'Private prayers and reflections'],
   ['memo', 'sprout', 'Scripture memorization', 'Psalm 119:105 this week'],
 ]
   .map(
     ([v, i, t, s]) =>
       `<button class="tile" data-act="${v === 'memo' ? 'go' : 'go'}" data-arg="${v === 'memo' ? 'study' : v}">${ic(i)}<b>${t}</b><span>${s}</span></button>`,
   )
   .join('')}</div>
 <div class="sec-h"><h2>Reading plans</h2></div><div class="dgrid">${PLANS.disciple.map(planTile).join('')}</div>
 <div class="sec-h"><h2>Personal spiritual goals</h2></div><div class="dgrid"><div class="card">${goals()}</div></div>
 <div class="sec-h"><h2>Saved Scriptures</h2></div><div class="dgrid"><div class="card">${
   mine().savedVerses.length
     ? mine()
         .savedVerses.map((r) => `<div class="vq">${esc(VTEXT[r] || '')}<cite>${esc(r)} · KJV</cite></div>`)
         .join('')
     : '<p class="muted small">Save a verse from Scripture of the day to keep it here.</p>'
 }</div></div>
 <div class="dgrid" style="margin-top:4px"><button class="tile" data-act="go" data-arg="feed">${sv(ICON.SeedIcon)}<b>Open the ${T.feed}</b><span>Encourage someone today.</span></button><button class="tile" data-act="go" data-arg="circles">${ic('circles')}<b>${T.groups}</b><span>${mine().circles.length} joined</span></button></div>
 <p class="note">Placeholder: group study tools, study libraries and devotional series are still being designed.</p>`;
}
export function goals() {
  return `<ul style="list-style:none;padding:0;margin:0 0 10px">${mine()
    .goals.map(
      (g) =>
        `<li><label class="check" style="padding:6px 0"><input type="checkbox" data-change="goalToggle" data-goal="${g.id}" ${g.done ? 'checked' : ''}><span ${g.done ? 'style="text-decoration:line-through;color:var(--muted)"' : ''}>${esc(g.t)}</span></label></li>`,
    )
    .join(
      '',
    )}</ul><form data-form="goal" class="row"><label class="sr" for="goal-new">New goal</label><input class="input" id="goal-new" placeholder="Add a goal, e.g. Pray before work" style="flex:1"><button class="btn sm" type="submit">Add</button></form>`;
}
export const forms = {
  goal() {
    const t = byId('goal-new').value.trim();
    if (!t) return;
    if (needAccount('set goals')) return;
    mine().goals.push({ id: uid(), t, done: false });
    byId('goal-new').value = '';
    persist();
    render();
  },
};

export const changes = {
  goalToggle: (t) => {
    const g = mine().goals.find((x) => x.id === t.dataset.goal);
    if (!g) return;
    g.done = t.checked;
    persist();
    render();
  },
};
