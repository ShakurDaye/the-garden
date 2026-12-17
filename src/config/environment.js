// @ts-check
/**
 * Environments. In production these come from deployment configuration (see .env.example).
 * The preview simulates them in the browser so flag isolation can be demonstrated.
 */

/** @typedef {'development'|'qa'|'staging'|'production'} EnvironmentName */

/** @type {readonly EnvironmentName[]} */
export const ENVIRONMENTS = Object.freeze(['development', 'qa', 'staging', 'production']);

/** @type {Readonly<Record<EnvironmentName,string>>} */
export const ENVIRONMENT_LABELS = Object.freeze({
  development: 'Development',
  qa: 'QA',
  staging: 'Staging',
  production: 'Production',
});

/** The environment the preview starts in. */
export const DEFAULT_ENVIRONMENT = /** @type {EnvironmentName} */ ('production');

/** True for this browser-only build: nothing here is a real backend. */
export const IS_SIMULATED_PREVIEW = true;

/** Shown in diagnostics and the footer of admin pages. */
export const APP_VERSION = '0.3.0';
