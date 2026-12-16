// The example venue shown inside the phone on the landing page. One place to change it.
// No logo artwork is drawn here. Until the brand owner supplies its logo file, the name is set
// as text. To use the real logo: put the file in apps/web/static/brands/ and set `logo` below
// (see docs/STATUS.md, "Waiting on the founders").
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow-condensed/800-italic.css';

export const SHOWCASE_BRAND = {
  name: 'KFC',
  // Colours and the red-and-white stripes follow the brand board the founders supplied (16 Dec 2026).
  color: '#e4002b',
  onColor: '#ffffff',
  dark: '#000000',
  stripes: true,
  /** Path under /static to the official logo file, or null to show the name as text. */
  logo: null as string | null,
  /** Heavy condensed display face in the venue's style. The venue's own typeface is licensed;
   *  this is the closest open one (Barlow Condensed, SIL Open Font License). */
  font: "'Barlow Condensed', 'Arial Narrow', 'Helvetica Neue', sans-serif",
  /** Example order number shown on the screens. */
  orderNumber: 112,
} as const;

export type ShowState = 'enter' | 'waiting' | 'playing' | 'ready';
