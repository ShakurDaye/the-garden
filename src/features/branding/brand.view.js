import { appIconSVG, dcLogo, favURL, markSVG, nbLogo, wordmark } from '../../components/branding/logos.js';
import { ICON, sv } from '../../components/icons/icons.js';
import { phead } from '../../components/ui/ui.js';
import { CONFIG } from '../../config/branding.js';
import { S, V } from '../../lib/store.js';

export function brand() {
  const L = { cross: '#253E32', leaf: '#49654B', leaf2: '#A6B59A', ring: '#D9C496' },
    D = { cross: '#F5F2E8', leaf: '#A6B59A', leaf2: '#49654B', ring: '#D9C496' };
  const items = [
    [
      'Full logo',
      'var(--surface)',
      `<div style="text-align:center">${markSVG().replace('class="mark"', 'class="mark" style="width:84px;height:84px"')}<div>${wordmark(28)}</div><div class="tiny muted">${CONFIG.tagline}</div></div>`,
    ],
    [
      'Standalone symbol',
      'var(--surface)',
      markSVG().replace('class="mark"', 'class="mark" style="width:110px;height:110px"'),
    ],
    ['Horizontal navigation', 'var(--surface)', `<span class="hlogo">${markSVG()}${wordmark()}</span>`],
    [
      'Light mode',
      '#F5F2E8',
      `<span class="hlogo" style="color:#253E32">${markSVG(L).replace('class="mark"', 'class="mark" style="width:56px;height:56px"')}<b style="font-family:var(--serif);font-size:28px;color:#253E32">The Garden</b></span>`,
    ],
    [
      'Dark mode',
      '#253E32',
      `<span class="hlogo">${markSVG(D).replace('class="mark"', 'class="mark" style="width:56px;height:56px"')}<b style="font-family:var(--serif);font-size:28px;color:#F5F2E8">The Garden</b></span>`,
    ],
    [
      'Favicon (32 × 32)',
      'var(--surface)',
      `<div class="row"><img src="${favURL}" width="32" height="32" alt="Favicon at actual size"><img src="${favURL}" width="96" height="96" alt="Favicon enlarged"></div>`,
    ],
    ['Mobile app icon', 'var(--surface)', `<div style="width:120px;height:120px">${appIconSVG()}</div>`],
    ['New Believer', 'var(--surface)', `<div style="width:110px">${nbLogo()}</div>`],
    ['Disciple of Christ', 'var(--surface)', `<div style="width:110px">${dcLogo()}</div>`],
  ];
  const icons = [
    ['PrayingHandsIcon', 'Amen'],
    ['CloudReplyIcon', 'Replies'],
    ['SeedIcon', 'Share a Seed'],
    ['SavedSeedIcon', 'Save Seed'],
  ];
  const wrap = (c) => (!S.user && !V.guest ? `<div style="max-width:980px;margin:0 auto">${c}</div>` : c);
  return wrap(
    phead('Brand assets', 1) +
      `<div class="brandgrid">${items.map(([n, bg, art]) => `<figure><div class="art" style="background:${bg}">${art}</div><figcaption>${n}</figcaption></figure>`).join('')}</div>
 <div class="sec-h"><h2>Interaction icons</h2></div><div class="brandgrid">${icons.map(([k, l]) => `<figure><div class="art" style="height:120px"><div class="row" style="gap:20px"><span class="act" style="pointer-events:none">${sv(ICON[k])}</span><span class="act ${k === 'PrayingHandsIcon' ? 'amen' : k === 'SavedSeedIcon' ? 'save' : 'share'}" aria-pressed="true" style="pointer-events:none">${sv(ICON[k])}</span></div></div><figcaption>${k} · ${l} <span class="muted tiny">(inactive / active)</span></figcaption></figure>`).join('')}</div>
 <div class="sec-h"><h2>Palette</h2></div><div class="swatches">${Object.entries(CONFIG.palette)
   .map(([k, v]) => `<div><i style="background:${v}"></i><span><b>${k}</b><br>${v}</span></div>`)
   .join('')}</div>
 <div class="sec-h"><h2>Type</h2></div><div class="sect" style="padding-top:0"><p class="serif" style="font-size:30px;margin:0">Cormorant Garamond for Scripture</p><p style="font-size:18px">Figtree for Seeds, navigation and interface text.</p></div>`,
  );
}
