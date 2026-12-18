// @ts-check
/**
 * Real accounts through Supabase Auth (used when src/config/backend.js selects 'supabase').
 *
 * Supabase Auth stores passwords securely (bcrypt), sends verification and password-reset
 * emails, issues short-lived access tokens that it refreshes, and rate-limits sign-in attempts.
 * The database enforces the rest: the handle_new_user trigger applies the registration and
 * closed-beta rules and gives every new account the Member role; row-level security protects
 * every table. Nothing here can grant a role.
 */
import { supabase, setRemember } from '../../lib/supabase-client.js';
import { SITE_URL } from '../../config/backend.js';
import { isEmail, pwOk } from '../../lib/validation.js';
import { AppError, FeatureUnavailableError, ValidationError } from '../../lib/errors.js';
import { USERNAME_PATTERN } from './auth.service.js';

/** App journey keys ↔ database journey values. */
const TO_DB_JOURNEY = { new: 'new_believer', disciple: 'disciple' };
const FROM_DB_JOURNEY = { new_believer: 'new', disciple: 'disciple' };

const SIGN_IN_FAILED = 'That email and password don’t match. Please try again.';
const UNAVAILABLE = 'The Garden can’t be reached right now. Check your connection and try again.';

/** A network or service failure, as opposed to something the person typed. */
class ServiceUnavailableError extends AppError {
  constructor() {
    super('service_unavailable', UNAVAILABLE);
  }
}

/** Where emails link back to: this page when it is the live site, otherwise the configured site. */
function redirectUrl() {
  const here = globalThis.location ? location.origin + location.pathname : '';
  return here.startsWith(SITE_URL.replace(/\/$/, '')) ? here : SITE_URL;
}

/** @param {any} res a Supabase response @returns {any} its data, or throws for service failures */
function dataOrUnavailable(res) {
  if (res?.error) throw new ServiceUnavailableError();
  return res.data;
}

/**
 * What the registration page should offer, from the database (the same rules the sign-up trigger enforces).
 * @returns {Promise<{mode:'invite'|'public'|'unavailable', message:string}>}
 */
export async function remoteRegistrationAvailability() {
  const sb = await supabase();
  const mode = dataOrUnavailable(await sb.rpc('registration_mode'));
  if (mode === 'unavailable')
    return { mode, message: 'Registration is closed right now. If you were invited, please check back soon.' };
  if (mode === 'invite') {
    const invitesOn = dataOrUnavailable(await sb.rpc('is_flag_enabled', { flag: 'beta_invitations' }));
    if (!invitesOn)
      return { mode: 'unavailable', message: 'The Garden is in a closed beta, and invitations are paused right now.' };
    return { mode, message: 'The Garden is in a closed beta. You need an invitation to create an account.' };
  }
  return { mode: 'public', message: '' };
}

/**
 * Field checks before sign-up. The database checks everything again.
 * @param {any} f @param {'invite'|'public'} mode @param {any} sb
 */
async function signUpErrors(f, mode, sb) {
  /** @type {Record<string,string>} */
  const e = {
    first: f.first ? '' : 'First name is required.',
    last: f.last ? '' : 'Last name is required.',
    username: !f.username
      ? 'Choose a username.'
      : !USERNAME_PATTERN.test(f.username)
        ? 'Use 3–20 letters, numbers or underscores.'
        : '',
    email: !f.email ? 'Email address is required.' : !isEmail(f.email) ? 'Enter a valid email address.' : '',
    password: pwOk(f.password) ? '' : 'Password does not meet the requirements below.',
    password2: !f.password2 ? 'Confirm your password.' : f.password !== f.password2 ? 'Passwords do not match.' : '',
    journey: TO_DB_JOURNEY[f.journey] ? '' : 'Choose where you are in your walk with Christ.',
    tos: f.tos ? '' : 'Please agree to the Terms of Service.',
    guidelines: f.guidelines ? '' : 'Please agree to the Community Guidelines.',
    invite: '',
  };
  if (!e.username && !dataOrUnavailable(await sb.rpc('username_available', { candidate: f.username })))
    e.username = 'That username is already taken.';
  if (mode === 'invite') {
    if (!f.invite) e.invite = 'Enter the invitation code from your invitation.';
    else if (!dataOrUnavailable(await sb.rpc('invitation_is_valid', { token: f.invite })))
      e.invite = 'That invitation code isn’t valid, has been used or has expired.';
  }
  return Object.fromEntries(Object.entries(e).filter(([, m]) => m));
}

/**
 * Create a Member account. Supabase emails a verification link; the account can sign in after
 * it is confirmed. Returns whether that confirmation is still needed.
 * @param {any} f form fields (first, last, username, email, password, password2, journey, tos, guidelines, invite)
 * @returns {Promise<{needsConfirmation:boolean, email:string}>}
 */
export async function remoteRegister(f) {
  const sb = await supabase();
  const avail = await remoteRegistrationAvailability();
  if (avail.mode === 'unavailable') throw new FeatureUnavailableError('new_user_registration', avail.message);
  const errors = await signUpErrors(f, avail.mode, sb);
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const res = await sb.auth.signUp({
    email: f.email,
    password: f.password,
    options: {
      emailRedirectTo: redirectUrl(),
      data: {
        username: f.username,
        first_name: f.first,
        last_name: f.last,
        journey: TO_DB_JOURNEY[f.journey],
        ...(avail.mode === 'invite' ? { invitation: f.invite } : {}),
      },
    },
  });
  if (res.error) {
    if (res.error.status === 429)
      throw new ValidationError({ form: 'Too many attempts. Please wait a few minutes and try again.' });
    if (/password/i.test(res.error.message || ''))
      throw new ValidationError({ password: 'Choose a stronger password that isn’t commonly used.' });
    // The database refused (invitation used meanwhile, username taken meanwhile, registration closed).
    throw new ValidationError({
      form: 'We couldn’t create your account. Please check your invitation and details, then try again.',
    });
  }
  return { needsConfirmation: !res.data?.session, email: f.email };
}

/**
 * The signed-in account, from the database, or null.
 * @returns {Promise<any|null>}
 */
export async function remoteCurrentUser() {
  const sb = await supabase();
  const { data } = await sb.auth.getSession();
  const session = data?.session;
  if (!session) return null;
  const id = session.user.id;
  const [prof, role] = await Promise.all([
    sb
      .from('profiles')
      .select('username, first_name, last_name, journey, bio, favorite_verse, testimony, beta_tester, created_at')
      .eq('id', id)
      .maybeSingle(),
    sb.from('user_roles').select('role').eq('user_id', id).maybeSingle(),
  ]);
  const p = dataOrUnavailable(prof);
  if (!p) return null; // an auth user without a profile has no access to The Garden
  return {
    id,
    username: p.username,
    first: p.first_name,
    last: p.last_name,
    email: session.user.email,
    journey: FROM_DB_JOURNEY[p.journey] || 'disciple',
    bio: p.bio || '',
    verse: p.favorite_verse || '',
    testimony: p.testimony || '',
    betaTester: !!p.beta_tester,
    joined: Date.parse(p.created_at),
    role: dataOrUnavailable(role)?.role || 'member',
  };
}

/**
 * Sign in with email and password. One generic message for wrong details, so the form never
 * reveals which emails are registered.
 * @param {string} email @param {string} password @param {boolean} remember
 */
export async function remoteSignIn(email, password, remember) {
  if (!isEmail(email)) throw new ValidationError({ form: 'Please log in with the email address you registered with.' });
  setRemember(remember);
  const sb = await supabase();
  const res = await sb.auth.signInWithPassword({ email, password });
  if (res.error) {
    if (res.error.status === 429)
      throw new ValidationError({ form: 'Too many attempts. Please wait a few minutes and try again.' });
    if (/not confirmed/i.test(res.error.message || ''))
      throw new ValidationError({
        form: 'Please confirm your email address first. Check your inbox for the link we sent.',
      });
    if (!res.error.status || res.error.status >= 500) throw new ServiceUnavailableError();
    throw new ValidationError({ form: SIGN_IN_FAILED });
  }
  const user = await remoteCurrentUser();
  if (!user) {
    await sb.auth.signOut();
    throw new ValidationError({ form: SIGN_IN_FAILED });
  }
  return user;
}

/** End the session on this device and with Supabase. */
export async function remoteSignOut() {
  const sb = await supabase();
  await sb.auth.signOut();
}

/** Email a reset link. Always reports the same result, whether or not the email is registered. @param {string} email */
export async function remoteSendPasswordReset(email) {
  if (!isEmail(email)) throw new ValidationError({ email: 'Enter a valid email address.' });
  const sb = await supabase();
  const res = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirectUrl() });
  if (res.error?.status === 429)
    throw new ValidationError({ email: 'Too many requests. Please wait a few minutes and try again.' });
}

/** Set a new password for the signed-in (or password-recovery) session. @param {string} password */
export async function remoteUpdatePassword(password) {
  if (!pwOk(password))
    throw new ValidationError({ password: 'Use 8+ characters with upper- and lowercase letters and a number.' });
  const sb = await supabase();
  const res = await sb.auth.updateUser({ password });
  if (res.error) {
    if (/password/i.test(res.error.message || ''))
      throw new ValidationError({
        password: 'Choose a stronger password that isn’t commonly used, and different from your old one.',
      });
    throw new ServiceUnavailableError();
  }
}

/**
 * Follow sign-in changes made elsewhere: another tab, a refreshed or expired session, or the
 * password-recovery link. @param {(event:string)=>void} handler
 */
export async function onRemoteAuthChange(handler) {
  const sb = await supabase();
  sb.auth.onAuthStateChange((/** @type {string} */ event) => handler(event));
}
