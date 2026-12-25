// Plain values with no dependencies. The web app imports these from '@hopsira/contracts/constants'
// so the browser does not have to download the validation library that the schemas in index.ts need.

export const LOCALES = ['tr', 'en', 'ar', 'ru', 'de'] as const;

/** Lead (demo request) form. Version string is stored with the consent. */
export const LEAD_CONSENT_VERSION = 'lead-notice-2026-12-25-draft-2';
