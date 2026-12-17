import { esc } from '../../lib/dom.js';

export const leafP = (x, y, r, s = 1) =>
  `<path d="M0 0Q4.5-4 10 0Q4.5 4 0 0Z" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`;
export function markSVG(o = {}) {
  const c = o.cross || 'var(--mark-cross)',
    l = o.leaf || 'var(--mark-leaf)',
    l2 = o.leaf2 || 'var(--mark-leaf2)',
    r = o.ring || 'var(--mark-ring)';
  return `<svg class="mark" viewBox="0 0 64 64" role="img" aria-label="${esc(o.label || 'The Garden logo')}"><circle cx="32" cy="32" r="29" fill="none" stroke="${r}" stroke-width="1.5"/><path d="M32 11v41M23.5 21.5h17" stroke="${c}" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M32 53c-8-2-12.5-8-10.5-14.5 1.4-4.5 6-6.2 8.2-3.6M32 53c8-2 12.5-8 10.5-14.5-1.4-4.5-6-6.2-8.2-3.6" fill="none" stroke="${l}" stroke-width="1.5" stroke-linecap="round"/><g fill="${l}">${leafP(22, 44, -120, 0.95)}${leafP(23.5, 37, -165, 0.8)}${leafP(42, 44, -60, 0.95)}${leafP(40.5, 37, -15, 0.8)}${leafP(30.3, 34.8, -150, 0.6)}${leafP(33.7, 34.8, -30, 0.6)}</g><g fill="${l2}">${leafP(32, 53, -140, 0.7)}${leafP(32, 53, -40, 0.7)}</g></svg>`;
}
/** An accessible name for a meaningful image; decorative ones (empty label) are hidden from screen readers. */
const imgLabel = (label) => (label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"');

export function nbLogo(label = 'New Believer logo') {
  return `<svg viewBox="0 0 64 64" ${imgLabel(label)}><circle cx="32" cy="32" r="29" fill="color-mix(in srgb,#A6B59A 18%,transparent)" stroke="#A6B59A" stroke-width="1.6"/><path d="M32 12v22M25 19h14" stroke="var(--mark-leaf)" stroke-width="3" stroke-linecap="round"/><path d="M19 48.5c8-3 18-3 26 0" stroke="#A6B59A" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M32 47v-9" stroke="var(--mark-leaf)" stroke-width="2" stroke-linecap="round"/><g fill="#A6B59A">${leafP(32, 41, -150, 1.05)}</g><g fill="#49654B">${leafP(32, 40, -30, 1.05)}</g><circle cx="32" cy="32" r="24.5" fill="none" stroke="#F5F2E8" stroke-opacity=".0"/></svg>`;
}
export function dcLogo(label = 'Disciple of Christ logo') {
  const rays = [-70, -45, -20, 20, 45, 70]
    .map((a) => {
      const rad = ((a - 90) * Math.PI) / 180,
        x1 = 32 + Math.cos(rad) * 12,
        y1 = 22 + Math.sin(rad) * 12,
        x2 = 32 + Math.cos(rad) * 18,
        y2 = 22 + Math.sin(rad) * 18;
      return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
    })
    .join('');
  return `<svg viewBox="0 0 64 64" ${imgLabel(label)}><circle cx="32" cy="32" r="29" fill="color-mix(in srgb,#D9C496 18%,transparent)" stroke="#D9C496" stroke-width="1.6"/><g stroke="#D9C496" stroke-width="1.6" stroke-linecap="round">${rays}</g><path d="M32 11v24M26 17.5h12" stroke="var(--mark-leaf)" stroke-width="3" stroke-linecap="round"/><path d="M15 40.5c5.5-3 11.5-3 17 0 5.5-3 11.5-3 17 0v8c-5.5-3-11.5-3-17 0-5.5-3-11.5-3-17 0z" fill="#F5F2E8" stroke="var(--mark-leaf)" stroke-width="1.8" stroke-linejoin="round"/><path d="M32 40.5v8M19 43.5c3.5-1.5 7-1.5 10 0M35 43.5c3-1.5 6.5-1.5 10 0" stroke="#A6B59A" stroke-width="1.2" stroke-linecap="round" fill="none"/></svg>`;
}
export const wordmark = (size = 24) =>
  `<b style="font-family:var(--serif);font-size:${size}px;font-weight:700">The Garden</b>`;
export function faviconSVG() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#253E32"/><path d="M16 5v22M11 10h10" stroke="#F5F2E8" stroke-width="2.6" stroke-linecap="round"/><path d="M16 27c-4-1-6-4-5-7.5M16 27c4-1 6-4 5-7.5" stroke="#A6B59A" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M11 20q-3-1-4-4 3 0 4 4zM21 20q3-1 4-4-3 0-4 4z" fill="#A6B59A"/></svg>`;
}
export function appIconSVG() {
  return `<svg viewBox="0 0 120 120" role="img" aria-label="App icon"><defs><linearGradient id="ag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d4a3b"/><stop offset="1" stop-color="#1d3127"/></linearGradient></defs><rect width="120" height="120" rx="27" fill="url(#ag)"/><g transform="translate(20 20) scale(1.25)">${markSVG({ cross: '#F5F2E8', leaf: '#A6B59A', leaf2: '#49654B', ring: '#D9C496' }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`;
}
export const favURL = 'data:image/svg+xml,' + encodeURIComponent(faviconSVG());
