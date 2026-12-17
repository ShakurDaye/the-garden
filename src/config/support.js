// @ts-check
/**
 * Support contacts. The security channel is protected: it is not a feature flag and stays
 * available even when Website Issue Reporting is switched off.
 * Production values come from environment configuration (SECURITY_CONTACT_EMAIL).
 */
export const SUPPORT = Object.freeze({
  securityChannel:
    'Email security@thegarden.example with details of the vulnerability. Please do not post security problems publicly. (Placeholder address for the preview.)',
});
