import { userData } from '../../lib/user-data.js';
import { S } from '../../lib/store.js';
import { requirePermission } from '../../lib/auth/permissions.js';
import { ValidationError } from '../../lib/errors.js';

export const MOD = {
  reject: [
    [/\bidiot\b|\bstupid\b|\bloser\b|\bworthless\b|\bshut up\b/i, 'Bullying and harassment'],
    [/\bi hate you\b|\bkill you\b|\bhurt you\b/i, 'Threats and hostility'],
    [/\bf+u+c+k|\bsh[i1]t\b|\bb[i1]tch\b/i, 'Abusive profanity'],
    [/\bbuy \d[\d,]* followers\b|\bwire me\b|\bsend (me )?gift cards?\b/i, 'Spam and scams'],
  ],
  hold: [
    [/https?:\/\//i, 'Contains a link'],
    [/\bcrypto\b|\binvestment opportunit|\bguaranteed (income|returns)\b/i, 'Possible financial solicitation'],
  ],
};
export function moderate(text) {
  // Production: if the moderation service is unavailable, hold for review instead of publishing.
  for (const [re, why] of MOD.reject) if (re.test(text)) return { d: 'reject', why };
  for (const [re, why] of MOD.hold) if (re.test(text)) return { d: 'hold', why };
  const letters = text.replace(/[^A-Za-z]/g, '');
  if (letters.length > 24 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7)
    return { d: 'hold', why: 'Excessive capital letters' };
  return { d: 'approve' };
}
/** Statuses that block posting (Seeds, replies, shares). */
export const NO_POSTING = Object.freeze([
  'Posting Restricted',
  'Temporarily Suspended',
  'Permanently Banned',
  'Pending Review',
]);
/** Statuses that also block reactions such as Amen. */
export const NO_INTERACTION = Object.freeze(['Temporarily Suspended', 'Permanently Banned']);

/** May this account post? Defaults to the signed-in account. @param {{username?:string}|null} [user] */
export const canPost = (user = S.user) => !NO_POSTING.includes(userData(user?.username).accountStatus);
/** May this account react (Amen)? @param {{username?:string}|null} [user] */
export const canInteract = (user = S.user) => !NO_INTERACTION.includes(userData(user?.username).accountStatus);

/** The permission each moderation action needs (audit H-1). */
export const MODERATION_ACTION_PERMISSION = Object.freeze({
  approve: 'moderation.review',
  remove: 'moderation.review',
  restore: 'moderation.review',
  warn: 'moderation.review',
  restrict: 'moderation.suspend',
  suspend: 'moderation.suspend',
  ban: 'moderation.ban',
});

/** Throws unless `actor` may take moderation action `act`. @param {any} actor @param {string} act */
export function requireModerationPermission(actor, act) {
  const permission = MODERATION_ACTION_PERMISSION[/** @type {keyof typeof MODERATION_ACTION_PERMISSION} */ (act)];
  if (!permission) throw new ValidationError({ action: 'Unknown moderation action.' });
  requirePermission(actor, permission);
}
