import { sampleSeeds } from '../content/demo-data.js';
import { H, NOW } from './dom.js';
import { initialFlagState, FLAG_DEFINITIONS } from '../config/feature-flags.js';
import { ENVIRONMENTS, DEFAULT_ENVIRONMENT } from '../config/environment.js';
import { sampleIssues, SAMPLE_FLAG_HISTORY } from '../content/demo-issues.js';
import { DEMO_ACCOUNTS } from '../content/demo-data.js';

export const KEY = 'garden-preview-v1';
/** Application state. Preview: browser storage. Production: Supabase tables (see docs/database-schema.md). @type {Record<string, any>} */
export const S = {};
/** Replace the whole state object in place (keeps every module's reference valid). */
export function replaceState(next) {
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, next);
}
export function fresh() {
  return {
    env: DEFAULT_ENVIRONMENT,
    flagState: initialFlagState(),
    flagHistory: SAMPLE_FLAG_HISTORY(),
    flagOverrides: {},
    issues: sampleIssues(),
    issueSeq: 4,
    audit: [],
    appLogs: [],
    grants: {},
    supportAlt: 'Email support@thegarden.example (placeholder address for the preview)',
    theme: null,
    user: null,
    remember: true,
    accounts: { ...DEMO_ACCOUNTS },
    seeds: sampleSeeds(),
    follows: ['graceinbloom', 'pastoreli'],
    blocked: [],
    muted: [],
    notifs: [
      {
        id: 'n1',
        type: 'follow',
        from: 'graceinbloom',
        text: 'added you to her Connections',
        ts: NOW - 0.5 * H,
        read: false,
      },
      {
        id: 'n2',
        type: 'mention',
        from: 'sampark',
        text: 'mentioned you in a Bible Discussion: "Would love to hear what you think about Romans 8."',
        ts: NOW - 3 * H,
        read: false,
        seed: 's6',
      },
      {
        id: 'n3',
        type: 'circle',
        from: 'c1',
        text: 'Morning Prayer Circle posted an announcement: praying through Psalm 23 this week.',
        ts: NOW - 7 * H,
        read: false,
      },
      {
        id: 'n4',
        type: 'mod',
        text: 'The Community Guidelines were updated. Take a moment to review them.',
        ts: NOW - 30 * H,
        read: true,
      },
    ],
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
    circles: ['c1'],
    lessonsSeen: [],
    plans: {},
    goals: [
      { id: 'g1', t: 'Read one chapter a day', done: false },
      { id: 'g2', t: 'Memorize Psalm 119:105', done: false },
    ],
    savedDevos: [],
    savedVerses: ['Psalm 46:10'],
    appeals: [],
    reports: [],
    account: { status: 'Active' },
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
    modQueue: [
      {
        id: 'q1',
        src: 'AI-flagged',
        a: 'promo_bot_77',
        t: 'Buy 1,000 followers now and grow your ministry FAST!!! http://example.invalid',
        reason: 'Spam / scam link',
        state: 'pending',
      },
      {
        id: 'q2',
        src: 'User report',
        a: 'stormcloud',
        t: "You're an idiot if you actually believe that.",
        reason: 'Harassment',
        state: 'pending',
      },
      {
        id: 'q3',
        src: 'AI-flagged',
        a: 'tiredmama',
        t: 'I struggle with anger and I hate how I talk to my kids lately. Please pray for me.',
        reason: 'Possible hostile language (likely false positive)',
        state: 'pending',
      },
    ],
    modLog: [],
    modStatuses: { promo_bot_77: 'Active', stormcloud: 'Warned', tiredmama: 'Active' },
    modViolations: { promo_bot_77: 0, stormcloud: 1, tiredmama: 0 },
  };
}
export const V = {
  view: 'landing',
  arg: null,
  filter: 'foryou',
  guest: false,
  pending: null,
  modal: null,
  menu: null,
  pop: null,
  replyTo: null,
  ptab: 'seeds',
  closetFilter: 'All',
  closetQ: '',
  q: '',
  memo: 0,
  drawer: false,
  notifTab: 'all',
  issueTab: 'backlog',
  issueFilters: { status: 'All', priority: 'All', assignee: 'All', q: '' },
  auditTab: 'all',
};
export const persist = () => {
  if (typeof localStorage === 'undefined') return;
  try {
    const o = { ...S };
    if (!S.remember) o.user = null;
    localStorage.setItem(KEY, JSON.stringify(o));
    if (!S.remember && S.user) sessionStorage.setItem(KEY + '-u', JSON.stringify(S.user));
    else sessionStorage.removeItem(KEY + '-u');
  } catch (e) {}
};
export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalize({ ...fresh(), ...JSON.parse(raw) });
  } catch (e) {}
  return null;
}
/** Bring older saved data up to date: new flags and demo accounts get their defaults. */
function normalize(st) {
  const init = initialFlagState();
  for (const env of ENVIRONMENTS) {
    st.flagState[env] ||= {};
    for (const d of FLAG_DEFINITIONS) st.flagState[env][d.key] ||= init[env][d.key];
  }
  st.accounts = { ...DEMO_ACCOUNTS, ...st.accounts };
  for (const k of Object.keys(DEMO_ACCOUNTS)) st.accounts[k].role = DEMO_ACCOUNTS[k].role;
  st.notifPrefs = { issue: true, ...st.notifPrefs };
  return st;
}
