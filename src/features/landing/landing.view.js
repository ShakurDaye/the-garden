import { go, openModal } from '../../app/runtime.js';
import { dcLogo, markSVG, nbLogo, wordmark } from '../../components/branding/logos.js';
import { ic } from '../../components/icons/icons.js';
import { themeBtn, toast } from '../../components/ui/ui.js';
import { CONFIG, T } from '../../config/branding.js';
import { votd } from '../../content/scripture.js';
import { esc } from '../../lib/dom.js';
import { journeyName } from '../../lib/session.js';
import { KEY, V } from '../../lib/store.js';

export function hills() {
  return `<svg class="hills" viewBox="0 0 1440 260" preserveAspectRatio="none" aria-hidden="true"><path d="M0 150Q240 70 480 130T960 110T1440 120V260H0z" fill="color-mix(in srgb,var(--sage) 45%,transparent)"/><path d="M0 200Q300 140 640 190T1440 170V260H0z" fill="color-mix(in srgb,var(--forest) 30%,transparent)"/></svg>`;
}
export function landing() {
  const v = votd();
  const d = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  return `<div class="lp-wrap">${hills()}
 <header class="lp-top"><a class="hlogo" href="#" data-act="go" data-arg="landing" aria-label="The Garden home">${markSVG()}${wordmark()}</a><div class="row">${themeBtn()}<button class="btn primary" data-act="go" data-arg="login">Log in</button></div></header>
 <main>
 <section class="lp-hero" aria-labelledby="votd">
  <div class="fade"><span class="votd-label">${ic('sun')}Scripture of the day · ${esc(d)}</span></div>
  <blockquote class="verse fade" id="votd">“${esc(v.t)}”</blockquote>
  <p class="fade"><span class="verse-ref">${esc(v.ref)}</span> <span class="muted">· King James Version</span></p>
  <div class="fade" style="margin-top:28px">${markSVG()}<h1 class="lp-name">${CONFIG.name}</h1><p class="lp-tag">${CONFIG.tagline}</p></div>
 </section>
 <section class="journey" aria-labelledby="jq"><h2 id="jq">Where are you in your walk with Christ?</h2>
  <div class="jcards">${['new', 'disciple']
    .map((j) => {
      const J = CONFIG.journeys[j];
      return `<button class="jcard" data-act="pickJourney" data-arg="${j}" aria-label="${J.name}: ${J.btn}">${j === 'new' ? nbLogo() : dcLogo()}<h3>${J.name}</h3><div class="jt">${J.tag}</div><div class="jv">Inspired by ${J.insp}</div><p>“${esc(J.desc)}”</p><span class="btn ${j === 'new' ? 'primary' : 'gold'}">${J.btn}</span></button>`;
    })
    .join('')}</div>
 </section>
 <p class="lp-foot">Already have an account? <a href="#" data-act="go" data-arg="login">Log in.</a></p>
 <section class="found"><q>${CONFIG.foundational.t}</q><p class="small muted" style="margin-top:6px">${CONFIG.foundational.ref} (${CONFIG.foundational.tr})</p><p class="small"><a href="#" data-act="go" data-arg="guidelines">Community Guidelines</a> · <a href="#" data-act="go" data-arg="brand">Brand assets</a></p><span class="sim">Interactive preview: sign-in, data and moderation are simulated in your browser.</span></section>
 </main></div>`;
}
export const actions = {
  pickJourney: (j) => {
    V.pending = j;
    try {
      sessionStorage.setItem(KEY + '-pj', j);
    } catch (e) {}
    openModal({ type: 'journeyNext', j });
  },
  guest: () => {
    V.guest = true;
    V.modal = null;
    toast(`Exploring as a guest · ${journeyName(V.pending)}`);
    go('home');
  },
};
export const modals = {
  journeyNext: (m) => {
    let b;
    const J = CONFIG.journeys[m.j];
    b = `<h2 id="mt">${J.btn}</h2><div style="width:80px;margin:0 0 10px">${m.j === 'new' ? nbLogo() : dcLogo()}</div><p class="muted">You chose <b>${J.name}</b>. We'll remember this choice so you only make it once.</p><button class="opt" data-act="go" data-arg="register">${ic('user')}<span><b>Create my account</b><span>Save your journey, plant Seeds and use your ${T.journal}.</span></span></button><button class="opt" data-act="guest">${ic('explore')}<span><b>Explore as a guest</b><span>Look around first. You can join anytime.</span></span></button>`;
    return b;
  },
};
