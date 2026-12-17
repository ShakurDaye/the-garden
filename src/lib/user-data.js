// @ts-check
/**
 * Personal data, kept separately for each account: Prayer Closet entries, Saved Seeds, Amens,
 * connections, blocks and mutes, goals, reading plans, saved devotionals and verses, circles,
 * account status and preferences.
 *
 * Earlier versions stored these once per browser, so every account signed in on the same device
 * shared them (audit finding C-1). `migrateLegacyUserData` moves that older data into the account
 * that next signs in, so nothing is lost.
 *
 * Production: these are per-user tables protected by row-level security (see docs/database-schema.md).
 */
import { S, persist } from './store.js';
import { NOW, H } from './dom.js';

/** Fields stored per account. */
export const PERSONAL_FIELDS = Object.freeze([
  'prayers',
  'follows',
  'blocked',
  'muted',
  'goals',
  'plans',
  'lessonsSeen',
  'savedDevos',
  'savedVerses',
  'circles',
  'notifPrefs',
  'privacy',
  'accountStatus',
  'amened',
  'saved',
]);

/** Starting content for a new account (fictional sample entries for the preview). */
export function defaultUserData() {
  return {
    prayers: [
      {
        id: 'p1',
        kind: 'Prayer',
        title: 'For Anne’s treatment',
        body: 'Lord, give Anne peace this week and give her doctors wisdom.',
        ts: NOW - 20 * H,
        answered: false,
      },
      {
        id: 'p2',
        kind: 'Answered',
        title: 'Job interview',
        body: 'Prayed for weeks about the new role. Got the call today. Thank You, Lord.',
        ts: NOW - 5 * 24 * H,
        answered: true,
      },
    ],
    follows: ['graceinbloom', 'pastoreli'],
    blocked: [],
    muted: [],
    goals: [
      { id: 'g1', t: 'Read one chapter a day', done: false },
      { id: 'g2', t: 'Memorize Psalm 119:105', done: false },
    ],
    plans: {},
    lessonsSeen: [],
    savedDevos: [],
    savedVerses: ['Psalm 46:10'],
    circles: ['c1'],
    notifPrefs: {
      amen: true,
      reply: true,
      share: true,
      follow: true,
      mention: true,
      circle: true,
      mod: true,
      issue: true,
    },
    privacy: { showJourney: true, replies: 'everyone' },
    accountStatus: 'Active',
    amened: [],
    saved: [],
  };
}

/** Read-only defaults for guests; guest actions are gated before they could write here. */
const guestData = defaultUserData();

/**
 * The personal data of `username` (default: the signed-in account). Created on first use.
 * @param {string|null|undefined} [username]
 * @returns {ReturnType<typeof defaultUserData>}
 */
export function userData(username = S.user?.username) {
  if (!username) return guestData;
  S.userData ||= {};
  S.userData[username] ||= defaultUserData();
  return S.userData[username];
}

/** Shorthand for the signed-in account's personal data. */
export const mine = () => userData();

const LEGACY_FIELDS = PERSONAL_FIELDS.filter((f) => !['accountStatus', 'amened', 'saved'].includes(f));

/** Move data saved by older versions (one shared copy per browser) out of the shared state. */
export function migrateLegacyUserData() {
  const seeds = S.seeds || [];
  const hasLegacy =
    LEGACY_FIELDS.some((f) => f in S) || 'account' in S || seeds.some((s) => 'amened' in s || 'saved' in s);
  if (!hasLegacy) return false;
  /** @type {Record<string, any>} */
  const legacy = defaultUserData();
  for (const f of LEGACY_FIELDS) {
    if (f in S) {
      legacy[f] = S[f];
      delete S[f];
    }
  }
  if (S.account) {
    legacy.accountStatus = S.account.status || 'Active';
    delete S.account;
  }
  legacy.amened = seeds.filter((s) => s.amened).map((s) => s.id);
  legacy.saved = seeds.filter((s) => s.saved).map((s) => s.id);
  for (const s of seeds) {
    delete s.amened;
    delete s.saved;
    delete s.shared;
  }
  S.legacyUserData = legacy;
  adoptLegacyUserData();
  persist();
  return true;
}

/** Give older shared data to the account now signed in, if that account has none yet. */
export function adoptLegacyUserData() {
  const username = S.user?.username;
  if (!username || !S.legacyUserData) return;
  S.userData ||= {};
  if (!S.userData[username]) S.userData[username] = S.legacyUserData;
  for (const a of S.appeals || []) a.user ||= username;
  delete S.legacyUserData;
  persist();
}
