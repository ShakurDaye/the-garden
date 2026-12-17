import { needAccount, render } from '../../app/runtime.js';
import { phead, toast } from '../../components/ui/ui.js';
import { DEVOS } from '../../content/demo-data.js';
import { VTEXT } from '../../content/scripture.js';
import { esc } from '../../lib/dom.js';
import { S, persist } from '../../lib/store.js';

export function devo(d, short) {
  const saved = S.savedDevos.includes(d.id);
  return `<p class="votd-label" style="margin:0">Devotional</p><h3 class="serif" style="font-size:26px;margin:4px 0 6px">${esc(d.t)}</h3><div class="vq">${esc(VTEXT[d.ref])}<cite>${esc(d.ref)} · KJV</cite></div><p>${esc(short ? d.body.slice(0, 220) + '…' : d.body)}</p><p class="small"><b>Reflect:</b> ${esc(d.prompt)}</p><div class="row">${short ? `<button class="btn sm" data-act="go" data-arg="devotionals">Read more</button>` : ''}<button class="btn sm ${saved ? 'primary' : ''}" data-act="saveDevo" data-arg="${d.id}" aria-pressed="${saved}">${saved ? 'Saved' : 'Save devotional'}</button></div><p class="tiny muted" style="margin-top:8px">Sample devotional written for this preview.</p>`;
}
export function devotionals() {
  return (
    phead('Devotionals') +
    `<div class="sect stack">${DEVOS.map((d) => `<div class="card">${devo(d, false)}</div>`).join('')}<h2>Saved devotionals</h2>${S.savedDevos.length ? S.savedDevos.map((id) => `<div class="card"><b>${esc(DEVOS.find((d) => d.id === id).t)}</b></div>`).join('') : '<div class="empty"><p>No saved devotionals yet.</p></div>'}</div>`
  );
}
export const actions = {
  saveDevo: (id) => {
    if (needAccount('save devotionals')) return;
    const i = S.savedDevos.indexOf(id);
    i > -1 ? S.savedDevos.splice(i, 1) : S.savedDevos.push(id);
    persist();
    render();
  },
  saveVerse: (r) => {
    if (needAccount('save Scriptures')) return;
    const i = S.savedVerses.indexOf(r);
    i > -1 ? S.savedVerses.splice(i, 1) : S.savedVerses.push(r);
    persist();
    toast(i > -1 ? 'Removed from Saved Scriptures' : 'Saved to your Scriptures');
    render();
  },
};
