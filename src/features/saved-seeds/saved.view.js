import { ic } from '../../components/icons/icons.js';
import { emptyState, gate, phead } from '../../components/ui/ui.js';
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
      : emptyState(
          'SavedSeedIcon',
          'No saved Seeds yet.',
          'Save Seeds that encourage you so you can revisit them later.',
        ))
  );
}
