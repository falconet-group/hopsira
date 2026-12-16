import type { Handle } from '@sveltejs/kit';
import { dirOf, isLocale, type Locale } from '@hopsira/i18n';

/** Language from the path prefix (/en/…), or `?lang=` on the demo pages; Turkish otherwise. */
function localeOf(url: URL): Locale {
  const first = url.pathname.split('/')[1];
  if (isLocale(first)) return first;
  if (url.pathname.startsWith('/demo/')) {
    const q = url.searchParams.get('lang');
    if (isLocale(q)) return q;
  }
  return 'tr';
}

export const handle: Handle = async ({ event, resolve }) => {
  const locale = localeOf(event.url);
  return resolve(event, {
    transformPageChunk: ({ html }) =>
      html.replace('%hopsira.lang%', locale).replace('%hopsira.dir%', dirOf(locale)),
  });
};
