// @ts-check
/**
 * Application error logging with correlation IDs.
 * Deliberately independent of the member-facing Issue Reporting feature: errors are captured
 * here whether or not Issue Reporting is enabled. In production this forwards to the
 * configured logging service (LOG_ENDPOINT in .env.example); in the preview it keeps a
 * protected in-browser log visible only to staff with `audit.read`.
 */
import { S, persist } from './store.js';

const MAX_LOG_ENTRIES = 200;
const SENSITIVE = /(password|token|secret|authorization|api[_-]?key)\s*[:=]\s*\S+/gi;

/** @returns {string} e.g. ERR-7K2Q9M */
export const newCorrelationId = () => 'ERR-' + Math.random().toString(36).slice(2, 8).toUpperCase();

/** @param {string} text */
export const redact = (text) => String(text || '').replace(SENSITIVE, '$1=[redacted]');

/**
 * Record an error and return its correlation ID for display to the user.
 * @param {unknown} error
 * @param {Record<string,unknown>} [context]
 */
export function logError(error, context = {}) {
  const id = newCorrelationId();
  const err = error instanceof Error ? error : new Error(String(error));
  const entry = {
    id,
    at: Date.now(),
    level: 'error',
    message: redact(err.message),
    // Stack is kept for staff investigation only and is never shown to members.
    stack: redact((err.stack || '').split('\n').slice(0, 6).join('\n')),
    context: { view: context.view ?? null, action: context.action ?? null, user: context.user ?? null },
  };
  try {
    if (!Array.isArray(S.appLogs)) S.appLogs = [];
    S.appLogs.push(entry);
    if (S.appLogs.length > MAX_LOG_ENTRIES) S.appLogs.splice(0, S.appLogs.length - MAX_LOG_ENTRIES);
    persist();
  } catch {
    /* logging must never throw */
  }
  console.error(`[${id}]`, err);
  return id;
}

/** The most recent correlation IDs, for optional inclusion in issue diagnostics. */
export const recentCorrelationIds = (count = 3) => (S.appLogs || []).slice(-count).map((l) => l.id);
