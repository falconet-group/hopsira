import type { Locale } from '@hopsira/contracts';
import type { GameMessages } from './tr.ts';

export type { GameMessages };

/** Each language is its own chunk, loaded with the guest page only. */
const loaders: Record<Locale, () => Promise<GameMessages>> = {
  tr: () => import('./tr.ts').then((x) => x.tr),
  en: () => import('./en.ts').then((x) => x.en),
  ar: () => import('./ar.ts').then((x) => x.ar),
  ru: () => import('./ru.ts').then((x) => x.ru),
  de: () => import('./de.ts').then((x) => x.de),
};

export const loadGameMessages = (l: Locale): Promise<GameMessages> => loaders[l]();
