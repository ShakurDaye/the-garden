// @ts-check
/**
 * Where accounts live.
 *
 * - 'supabase': real accounts in the beta Supabase project (Supabase Auth: secure password
 *   storage, email verification, password reset, sessions, rate limiting).
 * - 'local': the browser-only preview, kept until Supabase sign-in is verified on the live site.
 *
 * The publishable key is designed to be public: row-level security protects the data. The secret
 * (service_role) key must never appear in this repository or in the browser.
 */
export const SUPABASE_URL = 'https://aampvjtfonhreebqhmfx.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_dB9C1Wiv7f1RThcuGrIlrw_nml_xm8-';

/** Where verification and password-reset emails send people back to. */
export const SITE_URL = 'https://shakurdaye.github.io/the-garden/';

/** Backend used unless the page is opened with ?backend=supabase or ?backend=local. */
/** @type {'supabase'|'local'} */
export const DEFAULT_BACKEND = 'local';

const OVERRIDE_KEY = 'garden-backend';

/** @returns {'supabase'|'local'} */
export function backendMode() {
  try {
    const q = new URLSearchParams(globalThis.location?.search || '').get('backend');
    if (q === 'supabase' || q === 'local') sessionStorage.setItem(OVERRIDE_KEY, q);
    const stored = sessionStorage.getItem(OVERRIDE_KEY);
    if (stored === 'supabase' || stored === 'local') return stored;
  } catch {
    /* no browser storage (tests): use the default */
  }
  return DEFAULT_BACKEND;
}

export const usesSupabase = () => backendMode() === 'supabase';
