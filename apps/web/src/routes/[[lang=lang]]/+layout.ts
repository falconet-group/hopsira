import { catalogues, isLocale, type Locale } from '@hopsira/i18n';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = ({ params }) => {
  const locale: Locale = isLocale(params.lang) ? params.lang : 'tr';
  return { locale, m: catalogues[locale] };
};
