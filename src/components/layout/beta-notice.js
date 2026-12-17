// @ts-check
/** Dismissible Closed Beta notice, shown to invited testers above every page until they close it. */
import { S, persist } from '../../lib/store.js';
import { userData } from '../../lib/user-data.js';
import { ic } from '../icons/icons.js';

export function betaNotice() {
  const u = S.user?.username;
  if (!u || !S.accounts?.[u]?.betaTester || userData(u).betaNoticeDismissed) return '';
  return `<div class="beta-notice" role="note"><p><b>Welcome to The Garden Closed Beta.</b> Thank you for helping us build a Christ-centered community. As we continue improving the platform, you may encounter issues. Please use the Help &amp; Support button to report anything that isn't working as expected.</p><button class="iconbtn" data-act="dismissBetaNotice" aria-label="Dismiss the closed beta notice">${ic('x')}</button></div>`;
}

export const actions = {
  dismissBetaNotice: () => {
    const u = S.user?.username;
    if (!u) return;
    userData(u).betaNoticeDismissed = true;
    persist();
    document.querySelector('.beta-notice')?.remove();
  },
};
