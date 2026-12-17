// Test fixtures: fictional accounts and a clean state for every test.
import { S, replaceState, fresh } from '../../src/lib/store.js';
import { DEMO_ACCOUNTS } from '../../src/content/demo-data.js';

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

export function resetState(overrides = {}) {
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
