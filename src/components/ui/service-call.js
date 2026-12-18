// @ts-check
/**
 * Run a service call from a screen and turn its errors into messages: field errors next to
 * their fields, access and availability errors as a notice, anything unexpected logged with a
 * reference number. Shared by every feature so errors look and behave the same everywhere.
 */
import { S, V } from '../../lib/store.js';
import { logError } from '../../lib/logger.js';
import { setErr, toast } from './ui.js';

const EXPECTED = Object.freeze([
  'forbidden',
  'feature_unavailable',
  'not_found',
  'unauthenticated',
  'service_unavailable',
]);

/** Show a service error the shared way. @param {any} err @param {Record<string,string>} fieldIds */
function report(err, fieldIds) {
  if (err?.code === 'validation') {
    for (const [k, m] of Object.entries(err.fields || {})) if (fieldIds[k]) setErr(fieldIds[k], m);
    // Also as a notice, in case the screen re-renders and clears the inline message.
    toast(Object.values(err.fields || {})[0] || err.message);
  } else if (EXPECTED.includes(err?.code)) toast(err.message);
  else toast(`Something went wrong. Reference: ${logError(err, { view: V.view, user: S.user?.username })}`);
}

/**
 * @template T
 * @param {() => T} fn
 * @param {Record<string,string>} [fieldIds] maps error field names to input ids
 * @returns {{ok:true, value:T} | {ok:false}}
 */
export function attempt(fn, fieldIds = {}) {
  try {
    return { ok: true, value: fn() };
  } catch (e) {
    report(e, fieldIds);
    return { ok: false };
  }
}

/**
 * The same, for services that talk to the database.
 * @template T
 * @param {() => Promise<T>} fn
 * @param {Record<string,string>} [fieldIds]
 * @returns {Promise<{ok:true, value:T} | {ok:false}>}
 */
export async function attemptAsync(fn, fieldIds = {}) {
  try {
    return { ok: true, value: await fn() };
  } catch (e) {
    report(e, fieldIds);
    return { ok: false };
  }
}
