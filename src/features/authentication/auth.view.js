import { adoptLegacyUserData } from '../../lib/user-data.js';
import { go, openModal, render } from '../../app/runtime.js';
import { dcLogo, markSVG, nbLogo } from '../../components/branding/logos.js';
import { busy, pwField, setErr, themeBtn, toast } from '../../components/ui/ui.js';
import { CONFIG } from '../../config/branding.js';
import { DEMO_ACCOUNTS, USERS } from '../../content/demo-data.js';
import { notify } from '../notifications/notifications.service.js';
import { hashPw } from '../../lib/auth/password.js';
import { byId, esc, sleep } from '../../lib/dom.js';
import { journeyName } from '../../lib/session.js';
import { KEY, S, V, persist } from '../../lib/store.js';
import { pwOk } from '../../lib/validation.js';

export function login() {
  return `<div class="auth"><div style="position:absolute;top:12px;right:12px">${themeBtn()}</div><div class="card fade">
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
 <div class="sim" style="margin-top:6px;display:block">Simulated sign-in. Demo password for every demo account: <b>Garden123!</b>
 <div class="democard" role="group" aria-label="Demo accounts">${[
   ['gardenowner', 'Owner', 'Ezra Stone'],
   ['devlena', 'Developer', 'Lena Ortiz'],
   ['joyadmin', 'Administrator', 'Joy Martin'],
   ['calebmod', 'Moderator', 'Caleb Ward'],
   ['hannah', 'Member · Disciple of Christ', 'Hannah Brooks'],
   ['newleaf', 'Member · New Believer', 'Noah Lee'],
 ]
   .map(
     ([u, r, n]) =>
       `<button type="button" class="btn sm" data-act="demoLogin" data-arg="${u}"><b>${n}</b>&nbsp;<span class="muted">${r} · @${u}</span></button>`,
   )
   .join('')}</div></div>
 </div></div>`;
}
export function register() {
  const pj = V.pending;
  return `<div class="auth"><div style="position:absolute;top:12px;right:12px">${themeBtn()}</div><div class="card fade" style="width:min(100%,520px)">
 <div style="text-align:center"><button class="hlogo" data-act="go" data-arg="landing" aria-label="Back to The Garden home">${markSVG()}</button></div>
 <h1>Create Your Account</h1><p class="sub">${CONFIG.tagline}</p>
 <form data-form="register" novalidate>
 <div class="err" data-for="form" role="alert"></div>
 <div class="grid2" style="gap:0 12px"><div class="field"><label for="rg-first">First name</label><input class="input" id="rg-first" autocomplete="given-name"><div class="err" data-for="rg-first"></div></div>
 <div class="field"><label for="rg-last">Last name</label><input class="input" id="rg-last" autocomplete="family-name"><div class="err" data-for="rg-last"></div></div></div>
 <div class="field"><label for="rg-user">Username</label><input class="input" id="rg-user" autocomplete="username" placeholder="letters, numbers, underscores"><div class="err" data-for="rg-user"></div></div>
 <div class="field"><label for="rg-email">Email address</label><input class="input" id="rg-email" type="email" autocomplete="email"><div class="err" data-for="rg-email"></div></div>
 ${pwField('rg-pw', 'Password', 'new-password', 'pwStrength').replace('</div><div class="err"', '</div><ul class="req" id="pwreq" aria-live="polite"><li data-r="len">At least 8 characters</li><li data-r="up">An uppercase letter</li><li data-r="low">A lowercase letter</li><li data-r="num">A number</li></ul><div class="err"')}
 ${pwField('rg-pw2', 'Confirm password', 'new-password')}
 <fieldset class="field" style="border:0;padding:0;margin:0 0 14px"><legend style="font-weight:600;font-size:14px;margin-bottom:6px">Your walk with Christ</legend>
 <div class="chooser">${['new', 'disciple'].map((j) => `<label><input type="radio" name="rg-j" value="${j}" ${pj === j ? 'checked' : ''} style="accent-color:var(--forest)">${j === 'new' ? nbLogo('') : dcLogo('')}${CONFIG.journeys[j].name}</label>`).join('')}</div><div class="err" data-for="rg-j"></div></fieldset>
 <label class="check" style="margin-bottom:8px"><input type="checkbox" id="rg-tos"> <span>I agree to the <a href="#" data-act="modalTerms">Terms of Service</a>.</span></label><div class="err" data-for="rg-tos" style="margin:-4px 0 8px 30px"></div>
 <label class="check" style="margin-bottom:8px"><input type="checkbox" id="rg-cg"> <span>I agree to follow the <a href="#" data-act="modalGuidelines">Community Guidelines</a>.</span></label><div class="err" data-for="rg-cg" style="margin:-4px 0 8px 30px"></div>
 <button class="btn primary" style="width:100%;margin-top:8px" type="submit" id="rg-btn">Create Account</button>
 </form>
 <p class="small" style="text-align:center;margin-top:16px">Already have an account? <a href="#" data-act="go" data-arg="login">Log in.</a></p>
 <p class="sim">Simulated registration: your account is stored only in this browser. Email verification and secure password storage arrive with the backend.</p>
 </div></div>`;
}
export const actions = {
  demoLogin: (u) => {
    byId('li-id').value = u;
    byId('li-pw').value = 'Garden123!';
    document.querySelector('[data-form=login]').requestSubmit();
  },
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
    await sleep(800);
    busy(btn, 0);
    const all = { ...DEMO_ACCOUNTS, ...S.accounts };
    const acct = Object.values(all).find(
      (a) => a.username.toLowerCase() === id.toLowerCase() || a.email.toLowerCase() === id.toLowerCase(),
    );
    if (!acct || acct.pw !== hashPw(pw)) {
      setErr('form', 'That username or email and password don’t match. Please try again.');
      byId('li-pw').value = '';
      byId('li-pw').focus();
      return;
    }
    S.remember = byId('li-rem').checked;
    const { pw: _, ...u } = acct;
    S.user = { ...u };
    if (!S.accounts[u.username]) S.accounts[u.username] = acct;
    V.guest = false;
    V.pending = null;
    adoptLegacyUserData();
    persist();
    toast(`Welcome back, ${u.first}.`);
    go('home');
  },
  async register() {
    const g = (i) => byId(i).value.trim();
    const first = g('rg-first'),
      last = g('rg-last'),
      user = g('rg-user'),
      email = g('rg-email'),
      pw = byId('rg-pw').value,
      pw2 = byId('rg-pw2').value;
    const j = document.querySelector('[name=rg-j]:checked')?.value;
    const all = { ...DEMO_ACCOUNTS, ...S.accounts };
    const taken =
      Object.keys(all).some((k) => k.toLowerCase() === user.toLowerCase()) ||
      Object.keys(USERS).includes(user.toLowerCase());
    const e = {
      'rg-first': first ? '' : 'First name is required.',
      'rg-last': last ? '' : 'Last name is required.',
      'rg-user': !user
        ? 'Choose a username.'
        : !/^[A-Za-z0-9_]{3,20}$/.test(user)
          ? 'Use 3–20 letters, numbers or underscores.'
          : taken
            ? 'That username is already taken.'
            : '',
      'rg-email': !email
        ? 'Email address is required.'
        : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
          ? 'Enter a valid email address.'
          : Object.values(all).some((a) => a.email.toLowerCase() === email.toLowerCase())
            ? 'An account with this email already exists.'
            : '',
      'rg-pw': pwOk(pw) ? '' : 'Password does not meet the requirements below.',
      'rg-pw2': !pw2 ? 'Confirm your password.' : pw !== pw2 ? 'Passwords do not match.' : '',
      'rg-j': j ? '' : 'Choose where you are in your walk with Christ.',
      'rg-tos': byId('rg-tos').checked ? '' : 'Please agree to the Terms of Service.',
      'rg-cg': byId('rg-cg').checked ? '' : 'Please agree to the Community Guidelines.',
    };
    let first_bad = null;
    for (const k in e) {
      setErr(k, e[k]);
      if (e[k] && !first_bad) first_bad = k;
    }
    if (first_bad) {
      (byId(first_bad) || document.querySelector(`[name=${first_bad}]`))?.focus();
      return;
    }
    const btn = byId('rg-btn');
    busy(btn, 1, 'Creating your account…');
    await sleep(900);
    const acct = {
      role: 'member',
      first,
      last,
      username: user,
      email,
      pw: hashPw(pw),
      journey: j,
      bio: '',
      verse: '',
      joined: Date.now(),
    };
    S.accounts[user] = acct;
    const { pw: _, ...u } = acct;
    S.user = u;
    S.remember = true;
    V.guest = false;
    V.pending = null;
    try {
      sessionStorage.removeItem(KEY + '-pj');
    } catch (x) {}
    notify({
      type: 'mod',
      text: 'Welcome to The Garden! Verify your email to unlock public posting (simulated in this preview).',
    });
    adoptLegacyUserData();
    persist();
    toast(`Welcome to The Garden, ${first}!`);
    go('home');
  },
  forgot() {
    const e = byId('fp-email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) {
      setErr('fp-email', 'Enter a valid email address.');
      return;
    }
    V.modal = { type: 'forgot', sent: 1 };
    render();
  },
  pw() {
    const o = byId('cp-old').value,
      n = byId('cp-new').value;
    const acct = { ...DEMO_ACCOUNTS, ...S.accounts }[S.user.username];
    setErr('cp-old', acct && acct.pw === hashPw(o) ? '' : 'Current password is incorrect.');
    setErr('cp-new', pwOk(n) ? '' : 'Use 8+ characters with upper- and lowercase letters and a number.');
    if (acct.pw !== hashPw(o) || !pwOk(n)) return;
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
