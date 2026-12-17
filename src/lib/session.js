import { CONFIG } from '../config/branding.js';
import { S } from './store.js';

/** Registered accounts other than the signed-in one (public profile fields only via profile()). */
export const otherAccounts = () => Object.keys(S.accounts || {}).filter((u) => u !== me());
export const me = () => S.user?.username || null;
export function profile(u) {
  if (u === me())
    return {
      name: S.user.first + ' ' + S.user.last,
      bio: S.user.bio || '',
      verse: S.user.verse || '',
      journey: S.user.journey,
      color: '#49654B',
      cover: S.user.cover || '#A6B59A',
      testimony: S.user.testimony || '',
      self: true,
    };
  const a = S.accounts?.[u];
  if (!a) return { name: u, bio: '', journey: '', color: '#6b6b6b', cover: '#A6B59A', missing: true };
  return {
    name: `${a.first || ''} ${a.last || ''}`.trim() || u,
    bio: a.bio || '',
    verse: a.verse || '',
    journey: a.journey,
    color: '#49654B',
    cover: a.cover || '#A6B59A',
    testimony: a.testimony || '',
  };
}
export const initials = (n) =>
  n
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
export const journeyName = (j) => CONFIG.journeys[j]?.name || '';
