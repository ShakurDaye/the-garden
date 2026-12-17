// Test fixtures: fictional accounts and sample records, isolated from the application.
// The app itself starts empty (src/lib/store.js fresh()); tests that need people and content load
// this fixture world instead. Nothing here is ever imported by src/.
import { S, replaceState, fresh } from '../../src/lib/store.js';
import {
  DEMO_ACCOUNTS,
  CIRCLES,
  memberAccounts,
  sampleModeration,
  sampleNotifications,
  samplePersonalData,
  sampleSeeds,
} from './demo-content.js';
import { defaultUserData } from '../../src/lib/user-data.js';
import { sampleIssues } from './demo-issues.js';

export const account = (username) => {
  const { pw: _pw, ...user } = DEMO_ACCOUNTS[username];
  return user;
};
export const OWNER = () => account('gardenowner');
export const ADMIN = () => account('joyadmin');
export const DEVELOPER = () => account('devlena');
export const MODERATOR = () => account('calebmod');
export const MEMBER = () => account('hannah');
export const OTHER_MEMBER = () => account('newleaf');

/** The fictional test world: accounts, Seeds, issues, notifications, circles and moderation items. */
export function fixtureWorld() {
  return {
    ...fresh(),
    accounts: { ...memberAccounts(), ...structuredClone(DEMO_ACCOUNTS) },
    userData: Object.fromEntries(
      Object.keys(DEMO_ACCOUNTS).map((u) => [u, { ...defaultUserData(), ...samplePersonalData() }]),
    ),
    seeds: sampleSeeds(),
    issues: sampleIssues(),
    issueSeq: 4,
    notifs: sampleNotifications(),
    fellowshipCircles: structuredClone(CIRCLES),
    invitations: FIXTURE_INVITE_CODES.map((code, i) => ({
      id: 'INV-' + String(i + 1).padStart(4, '0'),
      code,
      email: '',
      note: 'Test fixture',
      createdBy: 'gardenowner',
      createdAt: Date.now(),
      expiresAt: Date.now() + 365 * 24 * 60 * 60 * 1000,
      acceptedAt: null,
      acceptedBy: null,
      revokedAt: null,
    })),
    supportAlt: 'Email support@thegarden.example (test fixture address)',
    ...sampleModeration(),
  };
}

/** Invitation codes that exist in the fixture world (tests register with these). */
export const FIXTURE_INVITE_CODES = Object.freeze(Array.from({ length: 10 }, (_, i) => `fixture-invite-${i + 1}`));

/** Load the fixture world (plus overrides) for one test. */
export function resetState(overrides = {}) {
  replaceState({ ...fixtureWorld(), ...overrides });
  return S;
}

/** The empty application exactly as a new deployment starts. */
export function cleanState(overrides = {}) {
  replaceState({ ...fresh(), ...overrides });
  return S;
}

export const validIssue = (extra = {}) => ({
  title: 'Prayer Closet search returns nothing',
  category: 'Something is broken',
  area: 'Prayer Closet',
  severity: 'Medium',
  description: 'Searching for a word I know is in an entry shows no results at all.',
  steps: '1. Open Prayer Closet\n2. Search "Anne"',
  ...extra,
});
