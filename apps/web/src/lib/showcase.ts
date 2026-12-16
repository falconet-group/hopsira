// The example venue shown inside the phone on the landing page. One place to change it.
// No logo artwork is drawn here. The wordmark file comes from Wikimedia Commons (see
// apps/web/static/brands/README.md); swap it for the brand owner's own file when they supply
// one. Set `logo` to null to show the name as text instead.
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
  logo: '/brands/kfc-wordmark.svg' as string | null,
  /** Heavy condensed display face in the venue's style. The venue's own typeface is licensed;
   *  this is the closest open one (Barlow Condensed, SIL Open Font License). */
  font: "'Barlow Condensed', 'Arial Narrow', 'Helvetica Neue', sans-serif",
  /** Example order number shown on the screens. */
  orderNumber: 112,
} as const;

export type ShowState = 'enter' | 'waiting' | 'playing' | 'ready';
