// @ts-check
/**
 * The one Supabase client. Loaded only when the Supabase backend is in use, from the vendored
 * browser bundle (src/vendor/supabase.js, @supabase/supabase-js 2.120.1, MIT licence).
 *
 * "Remember me" chooses where the session is kept: this browser (localStorage, survives closing
 * the browser) or this tab only (sessionStorage). Supabase refreshes the short-lived access token
 * automatically and ends the session when the refresh token expires or is revoked.
 */
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config/backend.js';

const REMEMBER_KEY = 'garden-remember';
/** @type {Promise<any>|null} */
let loading = null;
/** @type {any} */
let client = null;
/** @type {any} Replaced by tests with a fake client. */
let override = null;

/** Keep the next session in this browser (true) or only in this tab (false). @param {boolean} on */
export function setRemember(on) {
  try {
    localStorage.setItem(REMEMBER_KEY, on ? '1' : '0');
  } catch {
    /* storage unavailable */
  }
}
const remembered = () => {
  try {
    return localStorage.getItem(REMEMBER_KEY) !== '0';
  } catch {
    return true;
  }
};

/** Session storage that follows the Remember me choice, and clears the other place. */
const authStorage = {
  getItem: (/** @type {string} */ k) => localStorage.getItem(k) ?? sessionStorage.getItem(k),
  setItem: (/** @type {string} */ k, /** @type {string} */ v) => {
    (remembered() ? localStorage : sessionStorage).setItem(k, v);
    (remembered() ? sessionStorage : localStorage).removeItem(k);
  },
  removeItem: (/** @type {string} */ k) => {
    localStorage.removeItem(k);
    sessionStorage.removeItem(k);
  },
};

function loadBundle() {
  return new Promise((resolve, reject) => {
    const g = /** @type {any} */ (globalThis);
    if (g.supabase?.createClient) return resolve(g.supabase);
    const s = document.createElement('script');
    s.src = new URL('../vendor/supabase.js', import.meta.url).href;
    s.onload = () =>
      g.supabase?.createClient ? resolve(g.supabase) : reject(new Error('Supabase library did not load'));
    s.onerror = () => reject(new Error('Supabase library could not be downloaded'));
    document.head.appendChild(s);
  });
}

/** @returns {Promise<any>} the Supabase client */
export async function supabase() {
  if (override) return override;
  if (client) return client;
  loading ||= loadBundle().then((lib) => {
    client = lib.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: authStorage },
    });
    return client;
  });
  try {
    return await loading;
  } catch (e) {
    loading = null; // allow a retry after a network problem
    throw e;
  }
}

/** Tests only: use a fake client. @param {any} fake */
export function setSupabaseClientForTests(fake) {
  override = fake;
}
