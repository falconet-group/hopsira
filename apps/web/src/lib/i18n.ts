import { catalogues, isLocale, type Locale } from '@hopsira/i18n';

export const prefix = (l: Locale) => (l === 'tr' ? '' : `/${l}`);
export const homeHref = (l: Locale) => prefix(l) || '/';
export const docHref = (l: Locale, doc: string) => `${prefix(l)}/${doc}`;

/** Locale for the client-only demo pages: ?lang=, then the saved choice, then Turkish. */
export function demoLocale(url: URL): Locale {
  const q = url.searchParams.get('lang');
  if (isLocale(q)) return q;
  try {
    const saved = localStorage.getItem('hopsira.lang');
    if (isLocale(saved)) return saved;
  } catch {
    /* storage blocked */
  }
  return 'tr';
}

export const messages = (l: Locale) => catalogues[l];
