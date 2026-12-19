// The counter QR page: live and client-rendered, like the demo pages.
import { loadMessages } from '@hopsira/i18n';
import { demoLocale } from '$lib/i18n';
import type { LayoutLoad } from './$types';

export const prerender = false;
export const ssr = false;

export const load: LayoutLoad = async ({ url }) => {
  const locale = demoLocale(url);
  return { locale, m: await loadMessages(locale) };
};
