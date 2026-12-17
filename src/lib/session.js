import { CONFIG } from '../config/branding.js';
import { USERS } from '../content/demo-data.js';
import { S } from './store.js';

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
  return USERS[u] || { name: u, bio: '', journey: 'disciple', color: '#777', cover: '#A6B59A' };
}
export const initials = (n) =>
  n
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
export const journeyName = (j) => CONFIG.journeys[j]?.name || '';
