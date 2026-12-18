import { initialFlagState, FLAG_DEFINITIONS } from '../config/feature-flags.js';
import { ENVIRONMENTS, DEFAULT_ENVIRONMENT } from '../config/environment.js';

/**
 * Browser storage key for the local preview. Version 1 (`garden-preview-v1`) held the fictional
 * demonstration data; it is no longer read, and it is not deleted, so nothing a visitor typed is
 * destroyed (see docs/data-cleanup.md). Real beta data belongs in Supabase, not here.
 */
export const KEY = 'garden-local-v2';
export const LEGACY_KEY = 'garden-preview-v1';
/** Application state. Preview: browser storage. Production: Supabase tables (see docs/database-schema.md). @type {Record<string, any>} */
export const S = {};
/** Replace the whole state object in place (keeps every module's reference valid). */
export function replaceState(next) {
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, next);
}
/**
 * A clean, empty application: no accounts, Seeds, notifications, issues, moderation items or
 * audit history. Everything is created by real people using the app.
 */
export function fresh() {
  return {
    env: DEFAULT_ENVIRONMENT,
    flagState: initialFlagState(),
    flagHistory: [],
    flagOverrides: {},
    issues: [],
    issueSeq: 0,
    audit: [],
    appLogs: [],
    grants: {},
    supportAlt: '',
    theme: null,
    user: null,
    remember: true,
    accounts: {},
    seeds: [],
    notifs: [],
    appeals: [],
    reports: [],
    userData: {},
    fellowshipCircles: [],
    invitations: [],
    modQueue: [],
    modStatuses: {},
    modViolations: {},
  };
}
export const V = {
  view: 'landing',
  arg: null,
  filter: 'foryou',
  pending: null,
  /** Where to go after logging in, when a signed-out visitor opened a member page. */
  afterLogin: null,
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
/** Bring older saved data up to date: new flags get their defaults. Nothing else is added. */
function normalize(st) {
  const init = initialFlagState();
  for (const env of ENVIRONMENTS) {
    st.flagState[env] ||= {};
    for (const d of FLAG_DEFINITIONS) st.flagState[env][d.key] ||= init[env][d.key];
  }
  st.notifPrefs = { issue: true, ...st.notifPrefs };
  return st;
}
