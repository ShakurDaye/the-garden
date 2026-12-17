import { adoptLegacyUserData } from '../../lib/user-data.js';
import { go, openModal, render } from '../../app/runtime.js';
import { dcLogo, markSVG, nbLogo } from '../../components/branding/logos.js';
import { busy, pwField, setErr, themeBtn, toast } from '../../components/ui/ui.js';
import { CONFIG } from '../../config/branding.js';
import { attempt } from '../../components/ui/service-call.js';
import { createOwnerAccount, ownerSetupAvailable, registerAccount, signIn } from './auth.service.js';
import { registrationAvailability } from '../beta-access/beta-access.service.js';
import { hashPw } from '../../lib/auth/password.js';
import { byId, esc, sleep } from '../../lib/dom.js';
import { journeyName } from '../../lib/session.js';
import { KEY, S, V, persist } from '../../lib/store.js';
import { isEmail, pwOk } from '../../lib/validation.js';

export function login() {
  return `<main class="auth"><div style="position:absolute;top:12px;right:12px">${themeBtn()}</div><div class="card fade">
 <div style="text-align:center"><button class="hlogo" data-act="go" data-arg="landing" aria-label="Back to The Garden home" style="justify-content:center">${markSVG()}</button></div>
 <h1>Welcome Back</h1><p class="sub">Welcome back. Continue growing in your walk with Christ.</p>
 <form data-form="login" novalidate>
 <div class="err" data-for="form" role="alert" style="margin-bottom:10px"></div>
 <div class="field"><label for="li-id">Email address or username</label><input class="input" id="li-id" autocomplete="username"><div class="err" data-for="li-id"></div></div>
 ${pwField('li-pw', 'Password', 'current-password')}
 <div class="row between" style="margin-bottom:16px"><label class="check"><input type="checkbox" id="li-rem" checked> Remember me</label><a href="#" data-act="forgot">Forgot password?</a></div>
 <button class="btn primary" style="width:100%" type="submit" id="li-btn">Log in</button>
 </form>
 <p class="small" style="text-align:center;margin-top:16px">New to The Garden? <a href="#" data-act="go" data-arg="register">Create an account</a></p>
 ${ownerSetupAvailable() ? `<p class="note" style="margin-top:14px">No Owner account exists yet. <a href="#" data-act="go" data-arg="owner-setup">Set up the Owner account</a></p>` : ''}
 <p class="sim">Local preview: accounts are stored only in this browser until the database is connected.</p>
 </div></main>`;
}
/** Name, username, email, password and journey fields, shared by registration and Owner setup. */
function accountFields(pj) {
  return ` <div class="grid2" style="gap:0 12px"><div class="field"><label for="rg-first">First name</label><input class="input" id="rg-first" autocomplete="given-name"><div class="err" data-for="rg-first"></div></div>
 <div class="field"><label for="rg-last">Last name</label><input class="input" id="rg-last" autocomplete="family-name"><div class="err" data-for="rg-last"></div></div></div>
 <div class="field"><label for="rg-user">Username</label><input class="input" id="rg-user" autocomplete="username" placeholder="letters, numbers, underscores"><div class="err" data-for="rg-user"></div></div>
 <div class="field"><label for="rg-email">Email address</label><input class="input" id="rg-email" type="email" autocomplete="email"><div class="err" data-for="rg-email"></div></div>
 ${pwField('rg-pw', 'Password', 'new-password', 'pwStrength').replace('</div><div class="err"', '</div><ul class="req" id="pwreq" aria-live="polite"><li data-r="len">At least 8 characters</li><li data-r="up">An uppercase letter</li><li data-r="low">A lowercase letter</li><li data-r="num">A number</li></ul><div class="err"')}
 ${pwField('rg-pw2', 'Confirm password', 'new-password')}
 <fieldset class="field" style="border:0;padding:0;margin:0 0 14px"><legend style="font-weight:600;font-size:14px;margin-bottom:6px">Your walk with Christ</legend>
 <div class="chooser">${['new', 'disciple'].map((j) => `<label><input type="radio" name="rg-j" value="${j}" ${pj === j ? 'checked' : ''} style="accent-color:var(--forest)">${j === 'new' ? nbLogo('') : dcLogo('')}${CONFIG.journeys[j].name}</label>`).join('')}</div><div class="err" data-for="rg-j"></div></fieldset>`;
}
/** Form values for the shared account fields. */
function accountValues() {
  const g = (i) => byId(i).value.trim();
  return {
    first: g('rg-first'),
    last: g('rg-last'),
    username: g('rg-user'),
    email: g('rg-email'),
    password: byId('rg-pw').value,
    password2: byId('rg-pw2').value,
    journey: document.querySelector('[name=rg-j]:checked')?.value,
  };
}
/** Service field names → element ids. */
const FIELD_IDS = {
  first: 'rg-first',
  last: 'rg-last',
  username: 'rg-user',
  email: 'rg-email',
  password: 'rg-pw',
  password2: 'rg-pw2',
  journey: 'rg-j',
  tos: 'rg-tos',
  guidelines: 'rg-cg',
  invite: 'rg-invite',
  form: 'form',
};
const authCard = (title, sub, body) =>
  `<main class="auth"><div style="position:absolute;top:12px;right:12px">${themeBtn()}</div><div class="card fade" style="width:min(100%,520px)">
 <div style="text-align:center"><button class="hlogo" data-act="go" data-arg="landing" aria-label="Back to The Garden home">${markSVG()}</button></div>
 <h1>${title}</h1><p class="sub">${sub}</p>${body}</div></main>`;

export function register() {
  const avail = registrationAvailability();
  const login = `<p class="small" style="text-align:center;margin-top:16px">Already have an account? <a href="#" data-act="go" data-arg="login">Log in.</a></p>`;
  if (avail.mode === 'unavailable')
    return authCard(
      'Create Your Account',
      CONFIG.tagline,
      `<p class="result hold" role="status">${esc(avail.message)}</p>${login}`,
    );
  const code = V.view === 'register' && typeof V.arg === 'string' ? V.arg : '';
  return authCard(
    'Create Your Account',
    CONFIG.tagline,
    `${avail.mode === 'invite' ? `<p class="note" style="margin-top:0">${esc(avail.message)}</p>` : ''}
 <form data-form="register" novalidate>
 <div class="err" data-for="form" role="alert"></div>
 ${avail.mode === 'invite' ? `<div class="field"><label for="rg-invite">Invitation code</label><input class="input" id="rg-invite" autocomplete="off" spellcheck="false" value="${esc(code)}"><div class="err" data-for="rg-invite"></div></div>` : ''}
${accountFields(V.pending)}
 <label class="check" style="margin-bottom:8px"><input type="checkbox" id="rg-tos"> <span>I agree to the <a href="#" data-act="modalTerms">Terms of Service</a>.</span></label><div class="err" data-for="rg-tos" style="margin:-4px 0 8px 30px"></div>
 <label class="check" style="margin-bottom:8px"><input type="checkbox" id="rg-cg"> <span>I agree to follow the <a href="#" data-act="modalGuidelines">Community Guidelines</a>.</span></label><div class="err" data-for="rg-cg" style="margin:-4px 0 8px 30px"></div>
 <button class="btn primary" style="width:100%;margin-top:8px" type="submit" id="rg-btn">Create Account</button>
 </form>${login}
 <p class="sim">Local preview: your account is stored only in this browser until the database is connected. Email verification and secure password storage arrive with it.</p>`,
  );
}

/** One-time setup of the Owner account. Only offered while no Owner exists. */
export function ownerSetup() {
  if (!ownerSetupAvailable())
    return authCard(
      'Owner account',
      'The Owner account has already been set up.',
      `<p class="small" style="text-align:center"><a href="#" data-act="go" data-arg="login">Log in</a></p>`,
    );
  return authCard(
    'Set up the Owner account',
    'This runs once. The Owner controls The Garden’s settings, staff and beta access.',
    `<p class="note" style="margin-top:0">Choose your own password. It is never written into the code, and this page disappears once the Owner account exists. When the database is connected, the Owner is assigned there instead (see the beta launch guide).</p>
 <form data-form="ownerSetup" novalidate><div class="err" data-for="form" role="alert"></div>
${accountFields('disciple')}
 <button class="btn primary" style="width:100%;margin-top:8px" type="submit" id="rg-btn">Create the Owner account</button></form>`,
  );
}
/** Pause on sign-in and registration so the busy state is visible (and to slow guessing). */
const SIGN_IN_DELAY_MS = 600;
/** Sign the account in on this device. @param {any} user */
function startSession(user) {
  S.user = { ...user };
  V.guest = false;
  V.pending = null;
  adoptLegacyUserData();
  persist();
}
const clearErrors = () => document.querySelectorAll('.err[data-for]').forEach((e) => (e.textContent = ''));
function focusFirstError() {
  const bad = [...document.querySelectorAll('.err[data-for]')].find((e) => e.textContent);
  const id = bad?.getAttribute('data-for');
  if (id) (byId(id) || document.querySelector(`[name=${id}]`))?.focus();
}

export const actions = {
  pwToggle: (id, b) => {
    const i = byId(id);
    const show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    b.textContent = show ? 'Hide' : 'Show';
    b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  },
  forgot: () => openModal({ type: 'forgot' }),
  modalTerms: () => openModal({ type: 'terms' }),
  modalGuidelines: () => openModal({ type: 'guidelines' }),
  logout: () => {
    S.user = null;
    V.guest = false;
    V.pending = null;
    try {
      sessionStorage.removeItem(KEY + '-pj');
    } catch (e) {}
    persist();
    V.modal = null;
    toast('You have been logged out. Grace and peace.');
    go('landing');
  },
  changePw: () => openModal({ type: 'changePw' }),
};
export const forms = {
  async login() {
    const id = byId('li-id').value.trim(),
      pw = byId('li-pw').value;
    setErr('form', '');
    setErr('li-id', id ? '' : 'Enter your email address or username.');
    setErr('li-pw', pw ? '' : 'Enter your password.');
    if (!id || !pw) return;
    const btn = byId('li-btn');
    busy(btn, 1, 'Signing in…');
    await sleep(SIGN_IN_DELAY_MS);
    busy(btn, 0);
    const r = attempt(() => signIn(id, pw), { form: 'form' });
    if (!r.ok) {
      byId('li-pw').value = '';
      byId('li-pw').focus();
      return;
    }
    S.remember = byId('li-rem').checked;
    startSession(r.value);
    toast(`Welcome back, ${r.value.first}.`);
    go('home');
  },
  async register() {
    const f = {
      ...accountValues(),
      tos: byId('rg-tos').checked,
      guidelines: byId('rg-cg').checked,
      invite: byId('rg-invite')?.value.trim() || '',
    };
    clearErrors();
    const r = attempt(() => registerAccount(f), FIELD_IDS);
    if (!r.ok) return focusFirstError();
    const btn = byId('rg-btn');
    busy(btn, 1, 'Creating your account…');
    await sleep(SIGN_IN_DELAY_MS);
    busy(btn, 0);
    S.remember = true;
    try {
      sessionStorage.removeItem(KEY + '-pj');
    } catch (x) {}
    startSession(r.value);
    toast(`Welcome to The Garden, ${r.value.first}!`);
    go('home');
  },
  ownerSetup() {
    clearErrors();
    const r = attempt(() => createOwnerAccount(accountValues()), FIELD_IDS);
    if (!r.ok) return focusFirstError();
    S.remember = true;
    startSession(r.value);
    toast(`Welcome, ${r.value.first}. Your Owner account is ready.`);
    go('owner');
  },
  forgot() {
    const e = byId('fp-email').value.trim();
    if (!isEmail(e)) {
      setErr('fp-email', 'Enter a valid email address.');
      return;
    }
    V.modal = { type: 'forgot', sent: 1 };
    render();
  },
  pw() {
    const o = byId('cp-old').value,
      n = byId('cp-new').value;
    const acct = S.accounts[S.user.username];
    setErr('cp-old', acct && acct.pw === hashPw(o) ? '' : 'Current password is incorrect.');
    setErr('cp-new', pwOk(n) ? '' : 'Use 8+ characters with upper- and lowercase letters and a number.');
    if (!acct || acct.pw !== hashPw(o) || !pwOk(n)) return;
    S.accounts[S.user.username] = { ...acct, pw: hashPw(n) };
    persist();
    V.modal = null;
    render();
    toast('Password updated (simulated)');
  },
};
export const modals = {
  forgot: (m) => {
    let b;
    b = `<h2 id="mt">Reset your password</h2>${m.sent ? `<p class="result ok" style="margin:0">If an account exists for that address, a reset link would be on its way. <b>(Simulated: no email is sent in this preview.)</b></p>` : `<form data-form="forgot" novalidate><div class="field"><label for="fp-email">Email address</label><input class="input" id="fp-email" type="email"><div class="err" data-for="fp-email"></div></div><button class="btn primary" type="submit">Send reset link</button></form>`}`;
    return b;
  },
  terms: () => {
    let b;
    b = `<h2 id="mt">Terms of Service</h2><p class="muted">Placeholder. The full Terms of Service will be written with legal counsel before launch.</p>`;
    return b;
  },
  guidelines: () => {
    let b;
    b = `<h2 id="mt">Community Guidelines</h2><p>Speak with grace. No harassment, threats, hate speech, explicit content, spam or scams. Sincere questions, doubts and struggles are always welcome.</p><a href="#" data-act="go" data-arg="guidelines">Read the full guidelines</a>`;
    return b;
  },
  changePw: () => {
    let b;
    b = `<h2 id="mt">Change password</h2><form data-form="pw" novalidate>${pwField('cp-old', 'Current password', 'current-password')}${pwField('cp-new', 'New password', 'new-password')}<button class="btn primary" type="submit">Update password</button><p class="sim" style="margin-top:10px">Simulated. Production uses secure authentication.</p></form>`;
    return b;
  },
  needAccount: (m) => {
    let b;
    b = `<h2 id="mt">Join The Garden</h2><p class="muted">Create an account to ${esc(m.what)}. Your journey choice${V.pending ? ` (<b>${journeyName(V.pending)}</b>)` : ''} will be saved with it.</p><div class="row"><button class="btn primary" data-act="go" data-arg="register">Create an account</button><button class="btn" data-act="go" data-arg="login">Log in</button></div>`;
    return b;
  },
};

export const inputs = {
  /** Tick off each password requirement as the person types. */
  pwStrength: (t) => {
    const p = t.value;
    const met = { len: p.length >= 8, up: /[A-Z]/.test(p), low: /[a-z]/.test(p), num: /\d/.test(p) };
    document.querySelectorAll('#pwreq li').forEach((li) => li.classList.toggle('ok', met[li.dataset.r]));
  },
};
