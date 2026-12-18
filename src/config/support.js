// @ts-check
/**
 * Support contacts. The security channel is protected: it is not a feature flag and stays
 * available even when Website Issue Reporting is switched off.
 *
 * SECURITY_CONTACT_EMAIL is empty until the Owner chooses a real, monitored address (a beta
 * launch requirement, see docs/beta-launch.md). No placeholder address is shown to people.
 * Production reads it from environment configuration.
 */
export const SECURITY_CONTACT_EMAIL = '';

export const SUPPORT = Object.freeze({
  securityChannel: SECURITY_CONTACT_EMAIL
    ? `Email ${SECURITY_CONTACT_EMAIL} with details of the vulnerability. Please do not post security problems publicly.`
    : 'Please do not post security problems publicly. Tell The Garden team privately; a dedicated security contact will be published before launch.',
});
