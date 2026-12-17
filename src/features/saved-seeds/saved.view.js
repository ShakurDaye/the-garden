import { ICON, ic, sv } from '../../components/icons/icons.js';
import { gate, phead } from '../../components/ui/ui.js';
import { T } from '../../config/branding.js';
import { seedCard } from '../seeds/seed-card.view.js';
import { savedSeeds } from '../seeds/seeds.service.js';
import { S } from '../../lib/store.js';

export function saved() {
  if (!S.user) return phead(T.saved) + gate(T.saved);
  const L = savedSeeds();
  return (
    phead(T.saved) +
    `<div class="lock">${ic('lock')}Only you can see your ${T.saved}.</div>` +
    (L.length
      ? L.map((s) => seedCard(s)).join('')
      : `<div class="empty">${sv(ICON.SavedSeedIcon)}<p><b>No ${T.saved} yet.</b></p><p class="small">Tap the bookmark under any Seed to keep it here privately.</p></div>`)
  );
}
