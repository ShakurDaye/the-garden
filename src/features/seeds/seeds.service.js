// @ts-check
/**
 * Seeds: the rules behind planting, editing, deleting, Amens, saves, shares and replies.
 * Every write checks who is acting: only authors change their own Seeds (audit C-2), and
 * restricted accounts cannot post (audit H-2), whatever the screen shows.
 * Production: server actions over `seeds`, `replies`, `reactions`, `reposts`, `saved_seeds`.
 */
import { S, persist } from '../../lib/store.js';
import { uid } from '../../lib/dom.js';
import { userData } from '../../lib/user-data.js';
import { validRef } from '../../lib/validation.js';
import { CONFIG } from '../../config/branding.js';
import { AuthenticationError, AuthorizationError, NotFoundError, ValidationError } from '../../lib/errors.js';
import { canPost, canInteract } from '../moderation/moderation.service.js';
import { notify } from '../notifications/notifications.service.js';

/** Tell a Seed's author about real activity by someone else. Never sent to yourself. */
function tellAuthor(
  /** @type {any} */ seed,
  /** @type {string} */ from,
  /** @type {string} */ type,
  /** @type {string} */ text,
) {
  if (seed.a !== from) notify({ type, to: seed.a, from, text, seed: seed.id });
}

/** @typedef {{username: string}} Actor */

// ── Reading ──────────────────────────────────────────────────────────────

/** @param {string} id */
export const findSeed = (id) => (S.seeds || []).find((/** @type {any} */ s) => s.id === id);
/** The original Seed behind a share entry (or the Seed itself). @param {any} s */
export const orig = (s) => (s.share ? findSeed(s.share.of) : s);

/** Seeds visible to the signed-in account: published or their own, minus blocked and muted authors. */
export function liveSeeds() {
  const me = S.user?.username;
  const { blocked, muted } = userData();
  return (S.seeds || []).filter(
    (/** @type {any} */ s) => (s.status === 'live' || s.a === me) && !blocked.includes(s.a) && !muted.includes(s.a),
  );
}

/** @param {string} id */
export const hasAmened = (id) => userData().amened.includes(id);
/** @param {string} id */
export const hasSaved = (id) => userData().saved.includes(id);
/** Has this account shared Seed `id`? @param {string} id @param {string|undefined} [username] */
export const hasShared = (id, username = S.user?.username) =>
  (S.seeds || []).some((/** @type {any} */ s) => s.share && s.share.of === id && s.a === username);
/** Seeds the signed-in account saved, private to them. */
export const savedSeeds = () => {
  const ids = userData().saved;
  return (S.seeds || []).filter((/** @type {any} */ s) => !s.share && ids.includes(s.id));
};

// ── Validation ───────────────────────────────────────────────────────────

/**
 * Field errors for a Seed, keyed text / cat / ref. Empty object when valid.
 * @param {{t:string, cat:string, ref:string}} input
 */
export function seedInputErrors({ t, cat, ref }) {
  /** @type {Record<string,string>} */
  const e = {};
  if (!t) e.t = 'Write something before planting your Seed.';
  else if (t.length > CONFIG.charLimit)
    e.t = `Seeds can be up to ${CONFIG.charLimit} characters (${t.length - CONFIG.charLimit} over).`;
  if (!CONFIG.categories.includes(cat)) e.cat = 'Choose a category.';
  if (ref && !validRef(ref)) e.ref = 'Use a valid reference, like John 3:16 or Psalm 23.';
  return e;
}

/** @param {string} t */
export function replyInputError(t) {
  if (!t) return 'Write a reply first.';
  if (t.length > CONFIG.charLimit) return `Replies can be up to ${CONFIG.charLimit} characters.`;
  return '';
}

// ── Guards ───────────────────────────────────────────────────────────────

/** @param {Actor|null} actor */
function requireActor(actor) {
  if (!actor?.username) throw new AuthenticationError();
}
/** @param {Actor|null} actor */
function requireCanPost(actor) {
  requireActor(actor);
  if (!canPost(actor)) throw new AuthorizationError('Your account cannot post right now. See Settings for details.');
}
/** @param {Actor|null} actor @param {any} seed */
function requireAuthor(actor, seed) {
  requireActor(actor);
  if (!seed) throw new NotFoundError('That Seed no longer exists.');
  if (seed.a !== actor?.username) throw new AuthorizationError('You can only change your own Seeds.');
}

// ── Writing ──────────────────────────────────────────────────────────────

/**
 * @param {Actor|null} actor
 * @param {{t:string, cat:string, ref:string, img:any, status:'live'|'held'}} input
 */
export function createSeed(actor, input) {
  requireCanPost(actor);
  const errors = seedInputErrors(input);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const seed = {
    id: uid(),
    a: /** @type {Actor} */ (actor).username,
    t: input.t,
    cat: input.cat,
    ref: input.ref,
    img: input.img,
    ts: Date.now(),
    amens: 0,
    sharesN: 0,
    replies: [],
    status: input.status,
  };
  S.seeds.unshift(seed);
  persist();
  return seed;
}

/**
 * @param {Actor|null} actor @param {string} id
 * @param {{t:string, cat:string, ref:string, img:any, status:'live'|'held'}} input
 */
export function updateSeed(actor, id, input) {
  const seed = findSeed(id);
  requireAuthor(actor, seed);
  requireCanPost(actor);
  const errors = seedInputErrors(input);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  Object.assign(seed, {
    t: input.t,
    cat: input.cat,
    ref: input.ref,
    img: input.img || (seed.img && seed.img.svg ? seed.img : null),
    edited: true,
    status: input.status,
  });
  persist();
  return seed;
}

/** Delete your own Seed (and shares of it), or remove your own share. @param {Actor|null} actor @param {string} id */
export function deleteSeed(actor, id) {
  const seed = findSeed(id);
  requireAuthor(actor, seed);
  if (seed.share) {
    const original = findSeed(seed.share.of);
    if (original) original.sharesN = Math.max(0, original.sharesN - 1);
  } else {
    S.seeds = S.seeds.filter((/** @type {any} */ x) => !(x.share && x.share.of === id));
  }
  S.seeds = S.seeds.filter((/** @type {any} */ x) => x.id !== id);
  persist();
  return { wasShare: Boolean(seed.share) };
}

/** Toggle your Amen. Allowed while posting is restricted, not while suspended or banned. @param {Actor|null} actor @param {string} id */
export function toggleAmen(actor, id) {
  requireActor(actor);
  if (!canInteract(actor)) throw new AuthorizationError('Your account cannot react right now.');
  const seed = findSeed(id);
  if (!seed) throw new NotFoundError('That Seed no longer exists.');
  const mine = userData(/** @type {Actor} */ (actor).username).amened;
  const on = !mine.includes(id);
  if (on) mine.push(id);
  else mine.splice(mine.indexOf(id), 1);
  seed.amens = Math.max(0, seed.amens + (on ? 1 : -1));
  if (on) tellAuthor(seed, /** @type {Actor} */ (actor).username, 'amen', 'gave your Seed an Amen');
  persist();
  return on;
}

/** Saved Seeds are private, so saving is always allowed. @param {Actor|null} actor @param {string} id */
export function toggleSave(actor, id) {
  requireActor(actor);
  if (!findSeed(id)) throw new NotFoundError('That Seed no longer exists.');
  const mine = userData(/** @type {Actor} */ (actor).username).saved;
  const on = !mine.includes(id);
  if (on) mine.push(id);
  else mine.splice(mine.indexOf(id), 1);
  persist();
  return on;
}

/** Share a Seed, optionally with a reflection. Keeps the original author. @param {Actor|null} actor @param {string} id @param {string} reflection */
export function shareSeed(actor, id, reflection = '') {
  requireCanPost(actor);
  const original = findSeed(id);
  if (!original || original.share) throw new NotFoundError('That Seed no longer exists.');
  if (hasShared(id, /** @type {Actor} */ (actor).username))
    throw new ValidationError({ share: 'You already shared this Seed.' });
  if (reflection.length > CONFIG.charLimit)
    throw new ValidationError({ share: `Keep it under ${CONFIG.charLimit} characters.` });
  S.seeds.unshift({
    id: uid(),
    a: /** @type {Actor} */ (actor).username,
    ts: Date.now(),
    share: { of: id, refl: reflection },
    status: 'live',
    replies: [],
    amens: 0,
    sharesN: 0,
  });
  original.sharesN++;
  tellAuthor(original, /** @type {Actor} */ (actor).username, 'share', 'shared your Seed');
  persist();
}

/** Undo your share of a Seed. @param {Actor|null} actor @param {string} id */
export function unshareSeed(actor, id) {
  requireActor(actor);
  const mineEntry = (S.seeds || []).find(
    (/** @type {any} */ s) => s.share && s.share.of === id && s.a === /** @type {Actor} */ (actor).username,
  );
  if (!mineEntry) return false;
  deleteSeed(actor, mineEntry.id);
  return true;
}

/**
 * @param {Actor|null} actor @param {string} id
 * @param {{t:string, to?:string, status:'live'|'held'}} input
 */
export function addReply(actor, id, input) {
  requireCanPost(actor);
  const seed = findSeed(id);
  if (!seed) throw new NotFoundError('That Seed no longer exists.');
  const error = replyInputError(input.t);
  if (error) throw new ValidationError({ reply: error });
  seed.replies.push({
    id: uid(),
    a: /** @type {Actor} */ (actor).username,
    t: input.t,
    ts: Date.now(),
    to: input.to,
    status: input.status,
  });
  if (input.status === 'live') tellAuthor(seed, /** @type {Actor} */ (actor).username, 'reply', 'replied to your Seed');
  persist();
}
