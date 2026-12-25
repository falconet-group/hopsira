// The panel's language (Turkish by default, English and Arabic as options) and its look (light by
// default, dark as an option). Both choices are kept on the device (localStorage), so each
// tablet or PC at the counter can have its own.
import { ar } from './ar';
import { en } from './en';
import { tr, type Dict } from './tr';

export const LANGS = ['tr', 'en', 'ar'] as const;
export type Lang = (typeof LANGS)[number];
const dicts: Record<Lang, Dict> = { tr, en, ar };
/** Arabic is written right to left; the panel's layout follows. */
export const dirOf = (l: Lang) => (l === 'ar' ? 'rtl' : 'ltr');
export const THEMES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];
const KEY = 'hs_kasa_lang';
const THEME_KEY = 'hs_kasa_theme';

function read(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    /* private mode: the choice lasts until the page is closed */
  }
}

let lang = $state<Lang>(LANGS.find((l) => l === read(KEY)) ?? 'tr');
let look = $state<Theme>(read(THEME_KEY) === 'dark' ? 'dark' : 'light');

export const theme = {
  get current(): Theme {
    return look;
  },
  set(next: Theme) {
    look = next;
    write(THEME_KEY, next);
  },
};

export const language = {
  get current(): Lang {
    return lang;
  },
  set(next: Lang) {
    lang = next;
    write(KEY, next);
  },
};

/** The wording in the chosen language. Reading it in a template follows a language change. */
export const t: Dict = new Proxy(tr, { get: (_, key) => dicts[lang][key as keyof Dict] });

export const fill = (s: string, values: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''));

// Arabic keeps Western digits, so times and numbers read like the printed receipt.
const LOCALES: Record<Lang, string> = { tr: 'tr-TR', en: 'en-GB', ar: 'ar-u-nu-latn' };
const locale = () => LOCALES[lang];
export const hm = (iso: string | number) => new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
export const waitText = (seconds: number | null) =>
  seconds === null ? '—' : fill(t.stats.wait, { m: Math.floor(seconds / 60), s: String(seconds % 60).padStart(2, '0') });
/** "2027-03-10" → "10 Mart Çar" / "Wed 10 March" */
export const dayText = (businessDay: string) =>
  new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long', weekday: 'short', timeZone: 'UTC' }).format(new Date(`${businessDay}T00:00:00Z`));
export const monthText = (month: string) =>
  new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
