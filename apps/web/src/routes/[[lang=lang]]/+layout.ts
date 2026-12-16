import { isLocale, loadMessages, type Locale } from '@hopsira/i18n';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ params }) => {
  const locale: Locale = isLocale(params.lang) ? params.lang : 'tr';
  return { locale, m: await loadMessages(locale) };
};
