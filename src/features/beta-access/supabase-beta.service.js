// @ts-check
/**
 * Closed beta and Owner statistics from the beta database (Supabase backend).
 * Every call is checked by the database itself: the functions refuse anyone without
 * beta.manage / analytics.read, and only token hashes are stored.
 */
import { supabase } from '../../lib/supabase-client.js';
import { AppError, ValidationError } from '../../lib/errors.js';
import { isEmail } from '../../lib/validation.js';

/** @param {any} res */
function data(res) {
  if (res?.error) {
    if (res.error.code === '42501') throw new AppError('forbidden', 'You do not have permission to do that.');
    throw new AppError(
      'service_unavailable',
      'The Garden can’t be reached right now. Check your connection and try again.',
    );
  }
  return res.data;
}

/** @returns {Promise<Record<string, number>>} values keyed like analytics.service.js metrics */
export async function remoteOwnerMetrics() {
  const sb = await supabase();
  return data(await sb.rpc('owner_metrics'));
}

/** Accounts for the registrations chart and the tester list (profiles are readable to members). */
export async function remoteProfilesOverview() {
  const sb = await supabase();
  const rows = data(
    await sb
      .from('profiles')
      .select('username, first_name, last_name, beta_tester, created_at')
      .order('created_at', { ascending: false }),
  );
  return rows.map((/** @type {any} */ r) => ({
    username: r.username,
    first: r.first_name,
    last: r.last_name,
    betaTester: r.beta_tester,
    joined: Date.parse(r.created_at),
  }));
}

/** @returns {Promise<any[]>} invitations, newest first (no codes: only their hashes exist) */
export async function remoteInvitations() {
  const sb = await supabase();
  const rows = data(
    await sb
      .from('beta_invitations')
      .select('id, email, note, created_at, expires_at, accepted_at, revoked_at, accepted_by')
      .order('created_at', { ascending: false }),
  );
  return rows.map((/** @type {any} */ r) => ({
    id: r.id,
    email: r.email || '',
    note: r.note || '',
    createdAt: Date.parse(r.created_at),
    expiresAt: Date.parse(r.expires_at),
    acceptedAt: r.accepted_at ? Date.parse(r.accepted_at) : null,
    revokedAt: r.revoked_at ? Date.parse(r.revoked_at) : null,
    acceptedBy: r.accepted_by,
  }));
}

/**
 * Create an invitation. The code is returned once and never stored, so the link must be copied now.
 * @param {{email?:string, note?:string}} input @returns {Promise<string>} the invitation code
 */
export async function remoteCreateInvitation(input) {
  const email = String(input.email || '').trim();
  const note = String(input.note || '').trim();
  if (email && !isEmail(email)) throw new ValidationError({ email: 'Enter a valid email address, or leave it blank.' });
  if (note.length > 120) throw new ValidationError({ note: 'Keep the note under 120 characters.' });
  const sb = await supabase();
  return data(await sb.rpc('create_beta_invitation', { invitee_email: email || null, invitation_note: note || null }));
}

/** @param {string} id */
export async function remoteRevokeInvitation(id) {
  const sb = await supabase();
  data(await sb.rpc('revoke_beta_invitation', { invitation_id: id }));
}
