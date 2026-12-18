import { adoptLegacyUserData } from '../../lib/user-data.js';
import { go, openModal, render } from '../../app/runtime.js';
import { dcLogo, markSVG, nbLogo } from '../../components/branding/logos.js';
import { busy, pwField, setErr, themeBtn, toast } from '../../components/ui/ui.js';
import { CONFIG } from '../../config/branding.js';
import { attempt } from '../../components/ui/service-call.js';
import { createOwnerAccount, ownerSetupAvailable, registerAccount, signIn } from './auth.service.js';
import { registrationAvailability } from '../beta-access/beta-access.service.js';
import { usesSupabase } from '../../config/backend.js';
import { attemptAsync } from '../../components/ui/service-call.js';
import {
  remoteRegister,
  remoteRegistrationAvailability,
  remoteSendPasswordReset,
  remoteSignIn,
  remoteSignOut,
  remoteUpdatePassword,
} from './supabase-auth.service.js';
import { hashPw } from '../../lib/auth/password.js';
import { byId, esc, sleep } from '../../lib/dom.js';
import { KEY, S, V, persist } from '../../lib/store.js';
import { isEmail, pwOk } from '../../lib/validation.js';

export function login() {
  return `<main class="auth"><div style="position:absolute;top:12px;right:12px">${themeBtn()}</div><div class="card fade">
 <div style="text-align:center"><button class="hlogo" data-act="go" data-arg="landing" aria-label="Back to The Garden home" style="justify-content:center">${markSVG()}</button></div>
 <h1>Welcome Back</h1><p class="sub">Continue growing in your walk with Christ.</p>
 <form data-form="login" novalidate>
 <div class="err" data-for="form" role="alert" style="margin-bottom:10px"></div>
 <div class="field"><label for="li-id">${usesSupabase() ? 'Email address' : 'Email address or username'}</label><input class="input" id="li-id" autocomplete="${usesSupabase() ? 'email' : 'username'}"><div class="err" data-for="li-id"></div></div>
 ${pwField('li-pw', 'Password', 'current-password')}
 <div class="row between" style="margin-bottom:16px"><label class="check"><input type="checkbox" id="li-rem" checked> Remember me</label><a href="#" data-act="forgot">Forgot password?</a></div>
 <button class="btn primary" style="width:100%" type="submit" id="li-btn">Log In</button>
 </form>
 <p class="small" style="text-align:center;margin-top:16px">New to The Garden? <a href="#" data-act="go" data-arg="register">Create an account</a></p>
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

/** Registration availability from the database, loaded once per visit to the page. */
function remoteAvailability() {
  if (V.regAvail) return V.regAvail;
  V.regAvail = { mode: 'loading', message: '' };
  remoteRegistrationAvailability()
    .then((a) => (V.regAvail = a))
    .catch(
      () =>
        (V.regAvail = {
          mode: 'error',
          message: 'The Garden can’t be reached right now. Check your connection and try again.',
        }),
    )
    .finally(() => V.view === 'register' && render());
  return V.regAvail;
}

/** After sign-up: Supabase has emailed a verification link. */
function checkEmail(email) {
  return authCard(
    'Check your email',
    'One last step.',
    `<p class="result ok" role="status">We sent a confirmation link to <b>${esc(email)}</b>. Open it to activate your account, then log in.</p>
 <p class="small muted">Didn’t get it? Check your spam folder. The link expires after 24 hours.</p>
 <p class="small" style="text-align:center;margin-top:16px"><a href="#" data-act="go" data-arg="login">Go to Log in</a></p>`,
  );
}

export function register() {
  if (usesSupabase() && V.regDone) return checkEmail(V.regDone);
  const avail = usesSupabase() ? remoteAvailability() : registrationAvailability();
  const login = `<p class="small" style="text-align:center;margin-top:16px">Already have an account? <a href="#" data-act="go" data-arg="login">Log in.</a></p>`;
  if (avail.mode === 'loading')
    return authCard('Create Your Account', CONFIG.tagline, `<p class="small muted" role="status">Loading…</p>`);
  if (avail.mode === 'error')
    return authCard(
      'Create Your Account',
      CONFIG.tagline,
      `<p class="result no" role="alert">${esc(avail.message)}</p><button class="btn" data-act="retryRegistration">Try again</button>${login}`,
    );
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
 </form>${login}`,
  );
}

/** One-time setup of the Owner account. Only offered while no Owner exists. */
export function ownerSetup() {
  if (usesSupabase())
    return authCard(
      'Owner account',
      'The Owner is assigned in the database.',
      `<p class="small">Follow “Setting up your Owner account” in the beta launch guide (docs/beta-launch.md).</p><p class="small" style="text-align:center"><a href="#" data-act="go" data-arg="login">Log in</a></p>`,
    );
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
/** Choose a new password after opening the reset link from the email (Supabase only). */
export function resetPassword() {
  if (!usesSupabase() || !V.recovery)
    return authCard(
      'Reset your password',
      'Open the reset link from your email to choose a new password.',
      `<p class="small" style="text-align:center"><a href="#" data-act="go" data-arg="login">Back to Log in</a></p>`,
    );
  return authCard(
    'Choose a new password',
    'Use 8+ characters with upper- and lowercase letters and a number.',
    `<form data-form="resetPassword" novalidate><div class="err" data-for="form" role="alert"></div>${pwField('np-pw', 'New password', 'new-password')}
 <button class="btn primary" style="width:100%" type="submit" id="np-btn">Save new password</button></form>`,
  );
}

/** Pause on sign-in and registration so the busy state is visible (and to slow guessing). */
const SIGN_IN_DELAY_MS = 600;
/** Sign the account in on this device. @param {any} user */
function startSession(user) {
  S.user = { ...user };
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
  retryRegistration: () => {
    V.regAvail = null;
    render();
  },
  logout: async () => {
    if (usesSupabase()) await remoteSignOut().catch(() => {});
    S.user = null;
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
    const remember = byId('li-rem').checked;
    const r = usesSupabase()
      ? await attemptAsync(() => remoteSignIn(id, pw, remember), { form: 'form' })
      : attempt(() => signIn(id, pw), { form: 'form' });
    if (!r.ok) {
      byId('li-pw').value = '';
      byId('li-pw').focus();
      return;
    }
    S.remember = remember;
    startSession(r.value);
    toast(`Welcome back, ${r.value.first}.`);
    const next = V.afterLogin;
    V.afterLogin = null;
    go(next?.view || 'home', next?.arg);
  },
  async register() {
    const f = {
      ...accountValues(),
      tos: byId('rg-tos').checked,
      guidelines: byId('rg-cg').checked,
      invite: byId('rg-invite')?.value.trim() || '',
    };
    clearErrors();
    if (usesSupabase()) {
      const btn = byId('rg-btn');
      busy(btn, 1, 'Creating your account…');
      const remote = await attemptAsync(() => remoteRegister(f), FIELD_IDS);
      busy(btn, 0);
      if (!remote.ok) return focusFirstError();
      V.regDone = remote.value.email;
      return render();
    }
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
  async forgot() {
    const e = byId('fp-email').value.trim();
    if (!isEmail(e)) {
      setErr('fp-email', 'Enter a valid email address.');
      return;
    }
    if (usesSupabase() && !(await attemptAsync(() => remoteSendPasswordReset(e), { email: 'fp-email' })).ok) return;
    V.modal = { type: 'forgot', sent: 1 };
    render();
  },
  async resetPassword() {
    const r = await attemptAsync(() => remoteUpdatePassword(byId('np-pw').value), { password: 'np-pw', form: 'form' });
    if (!r.ok) return;
    V.recovery = false;
    toast('Your password has been changed.');
    go('home');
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
    toast('Password updated');
  },
};
export const modals = {
  forgot: (m) => {
    let b;
    b = `<h2 id="mt">Reset your password</h2>${m.sent ? `${usesSupabase() ? '<p class="result ok" style="margin:0" role="status">If an account exists for that email, we’ve sent a link to reset your password. It expires in one hour.</p>' : '<p class="result hold" style="margin:0">Password reset by email isn’t available yet. It will send a secure reset link to your email once account email is set up. Until then, please contact The Garden team.</p>'}` : `<form data-form="forgot" novalidate><div class="field"><label for="fp-email">Email address</label><input class="input" id="fp-email" type="email"><div class="err" data-for="fp-email"></div></div><button class="btn primary" type="submit">Send reset link</button></form>`}`;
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
    b = `<h2 id="mt">Change password</h2><form data-form="pw" novalidate>${pwField('cp-old', 'Current password', 'current-password')}${pwField('cp-new', 'New password', 'new-password')}<button class="btn primary" type="submit">Update password</button></form>`;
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
