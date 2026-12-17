// @ts-check
/**
 * Collects the permitted technical details for an issue report (browser side).
 * Only runs when Automatic Diagnostic Collection is on and the member leaves the box ticked.
 * The service sanitizes again before storing.
 */
import { S, V } from '../../lib/store.js';
import { APP_VERSION } from '../../config/environment.js';
import { recentCorrelationIds } from '../../lib/logger.js';
import { sanitizeDiagnostics } from './issue.schema.js';

/** Coarse browser name and major version only. */
function browserName(/** @type {string} */ ua) {
  const m = ua.match(/(Edg|OPR|Firefox|Chrome|Safari)\/(\d+)/);
  if (!m) return 'Unknown browser';
  const name = { Edg: 'Edge', OPR: 'Opera' }[m[1]] || m[1];
  const ver = m[1] === 'Safari' ? (ua.match(/Version\/(\d+)/) || [])[1] : m[2];
  return `${name} ${ver || ''}`.trim();
}

export function collectDiagnostics() {
  const ua = navigator.userAgent || '';
  const platform = /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPad/.test(ua)
      ? 'iOS'
      : /Mac/.test(ua)
        ? 'macOS'
        : /Win/.test(ua)
          ? 'Windows'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'Other';
  return sanitizeDiagnostics({
    page: V.prevView || 'unknown',
    browser: browserName(ua),
    platform,
    viewport: `${innerWidth}×${innerHeight}`,
    theme: document.documentElement.dataset.theme || 'system',
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    appVersion: APP_VERSION,
    environment: S.env,
    recentErrors: recentCorrelationIds(),
  });
}
