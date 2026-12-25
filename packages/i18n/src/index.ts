import type { Locale } from '@hopsira/contracts';
import { LOCALES } from '@hopsira/contracts/constants';
import type { Messages } from './tr.ts';

export { LOCALES, type Locale, type Messages };

/** Each language is its own chunk, so a page downloads only the one it shows. */
const loaders: Record<Locale, () => Promise<Messages>> = {
  tr: () => import('./tr.ts').then((x) => x.tr),
  en: () => import('./en.ts').then((x) => x.en),
  ar: () => import('./ar.ts').then((x) => x.ar),
  ru: () => import('./ru.ts').then((x) => x.ru),
  de: () => import('./de.ts').then((x) => x.de),
};

export const loadMessages = (l: Locale): Promise<Messages> => loaders[l]();

/** Languages whose catalogue is a machine-assisted draft awaiting a native speaker. */
export const NEEDS_REVIEW: readonly Locale[] = ['ar', 'ru', 'de'];

export const LANGUAGE_NAMES: Record<Locale, string> = {
  tr: 'Türkçe',
  en: 'English',
  ar: 'العربية',
  ru: 'Русский',
  de: 'Deutsch',
};

export const isLocale = (v: unknown): v is Locale =>
  typeof v === 'string' && (LOCALES as readonly string[]).includes(v);

export const dirOf = (l: Locale) => (l === 'ar' ? 'rtl' : 'ltr');

/** BCP 47 tag for Intl; Arabic keeps Western digits (spec 08 §4). */
export const intlTag = (l: Locale) => (l === 'ar' ? 'ar-u-nu-latn' : l);

/** Replace {name} placeholders. */
export const fmt = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

export const formatLira = (amount: number, l: Locale) =>
  new Intl.NumberFormat(intlTag(l), {
    style: 'currency',
    currency: 'TRY',
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 0,
  }).format(amount);
