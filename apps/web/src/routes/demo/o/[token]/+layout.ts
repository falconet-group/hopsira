// Game text loads with the guest page (small, one language), so opening a game never waits for it.
import { loadGameMessages } from '@hopsira/i18n/games';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ parent }) => {
  const { locale } = await parent();
  return { g: await loadGameMessages(locale) };
};
