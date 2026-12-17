import { IS_SIMULATED_PREVIEW } from '../../config/environment.js';
import { mine } from '../../lib/user-data.js';
import { go, openModal, render } from '../../app/runtime.js';
import { dcLogo, nbLogo } from '../../components/branding/logos.js';
import { ic } from '../../components/icons/icons.js';
import { gate, phead, toast } from '../../components/ui/ui.js';
import { CONFIG, T } from '../../config/branding.js';
import { notify } from '../notifications/notifications.service.js';
import { esc, uid } from '../../lib/dom.js';
import { journeyName, me, profile } from '../../lib/session.js';
import { KEY, S, V, fresh, persist, replaceState } from '../../lib/store.js';
import { isDark, setTheme } from '../../lib/theme.js';

/** Preview-only buttons that show how restrictions look and are enforced (audit L-3). */
const demoStatusControl = (st) =>
  `<p class="sim">Demo: preview how statuses look and how restrictions are enforced in the interface.</p><div class="chipset" style="margin-top:8px">${['Active', 'Warned', 'Posting Restricted'].map((x) => `<button class="chip" data-act="demoStatus" data-arg="${x}" aria-pressed="${st === x}">${x}</button>`).join('')}</div>`;

/** Appeals belong to the account that filed them. */
const myAppeals = () => (S.appeals || []).filter((a) => a.user === me());

export function settings() {
  if (!S.user) return phead('Settings') + gate('settings');
  const u = S.user;
  const st = mine().accountStatus;
  const tg = (k, l, obj = 'notifPrefs') =>
    `<label class="toggle"><span>${l}</span><input type="checkbox" data-change="savePref" data-pref="${obj}.${k}" ${mine()[obj][k] ? 'checked' : ''}></label>`;
  return (
    phead('Settings') +
    `
 <div class="setg"><h2>Account information</h2><p class="small" style="margin:0"><b>${esc(u.first)} ${esc(u.last)}</b> · @${esc(u.username)} · ${esc(u.email)}</p><div class="row" style="margin-top:10px"><button class="btn sm" data-act="editProfile">${ic('edit')}Edit profile</button><button class="btn sm" data-act="changePw">${ic('lock')}Change password</button></div></div>
 <div class="setg"><h2>Spiritual journey</h2><p class="small muted">Switching changes your Home dashboard only. Your Seeds, Connections, ${T.saved}, ${T.journal} entries and study history stay exactly as they are.</p>${['new', 'disciple'].map((j) => `<label class="radio"><input type="radio" name="sj" value="${j}" ${u.journey === j ? 'checked' : ''} data-change="changeJourney">${j === 'new' ? `<span style="width:36px;height:36px;display:inline-block">${nbLogo('')}</span>` : `<span style="width:36px;height:36px;display:inline-block">${dcLogo('')}</span>`}<span><b>${CONFIG.journeys[j].name}</b><br><span class="small muted">${CONFIG.journeys[j].tag}</span></span></label>`).join('')}</div>
 <div class="setg"><h2>Appearance</h2><label class="toggle"><span>Dark mode</span><input type="checkbox" data-act="themeToggle" ${isDark() ? 'checked' : ''}></label></div>
 <div class="setg"><h2>Notification preferences</h2>${tg('amen', 'Amens on my Seeds')}${tg('reply', 'Replies')}${tg('share', 'Shared Seeds')}${tg('follow', 'New Connections')}${tg('mention', 'Mentions')}${tg('circle', T.groups + ' announcements')}${tg('mod', 'Account and moderation updates')}</div>
 <div class="setg"><h2>Privacy</h2>${tg('showJourney', 'Show my spiritual journey on my profile', 'privacy')}<div class="field" style="margin-top:8px"><label for="pv-rep">Who can reply to my Seeds</label><select class="input" id="pv-rep" data-change="savePref" data-pref="privacy.replies"><option value="everyone" ${mine().privacy.replies === 'everyone' ? 'selected' : ''}>Everyone</option><option value="connections" ${mine().privacy.replies === 'connections' ? 'selected' : ''}>My Connections</option></select></div><p class="small muted" style="margin:0">${T.journal} entries and ${T.saved} are always private.</p></div>
 <div class="setg"><h2>Blocked users</h2>${
   mine().blocked.length
     ? mine()
         .blocked.map(
           (b) =>
             `<div class="ritem"><div class="grow"><b>${esc(profile(b).name)}</b><span>@${esc(b)}</span></div><button class="btn sm" data-act="block" data-arg="${esc(b)}">Unblock</button></div>`,
         )
         .join('')
     : '<p class="small muted" style="margin:0">No blocked accounts.</p>'
 }</div>
 <div class="setg"><h2>Muted users</h2>${
   mine().muted.length
     ? mine()
         .muted.map(
           (b) =>
             `<div class="ritem"><div class="grow"><b>${esc(profile(b).name)}</b><span>@${esc(b)}</span></div><button class="btn sm" data-act="mute" data-arg="${esc(b)}">Unmute</button></div>`,
         )
         .join('')
     : '<p class="small muted" style="margin:0">No muted accounts.</p>'
 }</div>
 <div class="setg"><h2>Community Guidelines</h2><p class="small" style="margin:0"><a href="#" data-act="go" data-arg="guidelines">Read the Community Guidelines</a></p></div>
 <div class="setg"><h2>Account status</h2><p><span class="tag ${st === 'Active' ? '' : st === 'Warned' ? 'warn' : 'danger'}">${esc(st)}</span></p>${st !== 'Active' ? `<div class="result ${st === 'Warned' ? 'hold' : 'no'}" style="margin:0 0 10px"><b>Why:</b> Bullying and harassment (Community Guidelines §2).<br><b>Duration:</b> ${st === 'Posting Restricted' ? '24 hours' : st === 'Temporarily Suspended' ? '7 days' : st === 'Warned' ? 'No restriction; a reminder only' : 'Until review'}<br><button class="btn sm" style="margin-top:8px" data-act="appeal">Submit an appeal</button></div>` : '<p class="small muted">Your account is in good standing.</p>'}
 ${IS_SIMULATED_PREVIEW ? demoStatusControl(st) : ''}</div>
 <div class="setg"><h2>Appeal history</h2>${
   myAppeals().length
     ? myAppeals()
         .map(
           (a) =>
             `<div class="ritem"><div class="grow"><b>${esc(a.what)}</b><span>${new Date(a.ts).toLocaleString()} · ${a.state}</span></div></div>`,
         )
         .join('')
     : '<p class="small muted" style="margin:0">No appeals submitted.</p>'
 }</div>
 <div class="setg"><h2>Session</h2><div class="row"><button class="btn" data-act="logout">${ic('logout')}Log out</button><button class="btn danger" data-act="delAccount">${ic('trash')}Delete account</button></div></div>
 <div class="setg"><h2>Brand</h2><a href="#" data-act="go" data-arg="brand">View logo variations and colors</a></div>`
  );
}
export const actions = {
  themeToggle: (a, el) => {
    setTheme(el.checked ? 'dark' : 'light');
    render();
  },
  appeal: () => {
    S.appeals.push({
      id: uid(),
      user: me(),
      what: 'Account status: ' + mine().accountStatus,
      ts: Date.now(),
      state: 'Submitted',
    });
    persist();
    toast('Appeal submitted. A person will review it (simulated).');
    render();
  },
  /** Preview-only demonstration of restrictions (audit L-3). Not present in production. */
  demoStatus: (s) => {
    if (!IS_SIMULATED_PREVIEW || !['Active', 'Warned', 'Posting Restricted'].includes(s)) return;
    mine().accountStatus = s;
    if (s !== 'Active')
      notify({ type: 'mod', text: `Demo: your account status is now ${s}. Reason: Bullying and harassment (§2).` });
    persist();
    render();
  },
  delAccount: () =>
    openModal({
      type: 'confirm',
      title: 'Delete your account?',
      text: 'In this preview, this erases your simulated account and all local data in this browser. This cannot be undone.',
      ok: 'Delete account',
      danger: 1,
      act: 'doDelAccount',
    }),
  doDelAccount: () => {
    try {
      localStorage.removeItem(KEY);
      sessionStorage.clear();
    } catch (e) {}
    replaceState(fresh());
    V.guest = false;
    V.modal = null;
    toast('Account deleted');
    go('landing');
  },
};

export const changes = {
  /** Notification and privacy preferences, saved per account. */
  savePref: (t) => {
    const [group, key] = t.dataset.pref.split('.');
    if (!['notifPrefs', 'privacy'].includes(group)) return;
    mine()[group][key] = t.type === 'checkbox' ? t.checked : t.value;
    persist();
    toast('Preference saved');
  },
  /** Changing journey changes the Home dashboard only; no other data is touched. */
  changeJourney: (t) => {
    if (!S.user || !['new', 'disciple'].includes(t.value)) return;
    S.user.journey = t.value;
    if (S.accounts[S.user.username]) S.accounts[S.user.username].journey = t.value;
    persist();
    toast(`Journey changed to ${journeyName(t.value)}. Everything else is preserved.`);
    render();
  },
};
