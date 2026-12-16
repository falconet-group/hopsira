// The example venue shown inside the phone on the landing page. One place to change it.
// No logo artwork is drawn here. The wordmark file comes from Wikimedia Commons (see
// apps/web/static/brands/README.md); swap it for the brand owner's own file when they supply
// one. Set `logo` to null to show the name as text instead.
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow-condensed/800-italic.css';

/** How a venue dresses the guest screen. */
export type ShowcaseBrand = {
  name: string;
  color: string;
  onColor: string;
  dark: string;
  /** Colour of the round badge in the middle of the waiting screen. */
  disc: string;
  stripes: boolean;
  /** Headings and buttons in heavy capitals (the example venue) or in sentence case (Hopsira). */
  caps: boolean;
  logo: string | null;
  /** Small symbol for the round badge, or null to show the name there. */
  mark: string | null;
  font: string;
  orderNumber: number;
};

export const SHOWCASE_BRAND: ShowcaseBrand = {
  name: 'KFC',
  // Colours and the red-and-white stripes follow the brand board the founders supplied (16 Dec 2026).
  color: '#e4002b',
  onColor: '#ffffff',
  dark: '#000000',
  disc: '#e4002b',
  stripes: true,
  caps: true,
  mark: null,
  /** Path under /static to the official logo file, or null to show the name as text. */
  logo: '/brands/kfc-wordmark.svg',
  /** Heavy condensed display face in the venue's style. The venue's own typeface is licensed;
   *  this is the closest open one (Barlow Condensed, SIL Open Font License). */
  font: "'Barlow Condensed', 'Arial Narrow', 'Helvetica Neue', sans-serif",
  /** Example order number shown on the screens. */
  orderNumber: 112,
};

// Hopsira's own look, for the phone in the hero: the guest page as it appears before a venue
// adds its branding. Logo files are copies from brand/logo.
export const HOPSIRA_BRAND: ShowcaseBrand = {
  name: 'Hopsira',
  color: '#ff5a20',
  onColor: '#14143c',
  dark: '#14143c',
  disc: '#14143c',
  stripes: false,
  caps: false,
  logo: '/brands/hopsira-logo.svg',
  mark: '/brands/hopsira-mark-reversed.svg',
  font: 'inherit',
  orderNumber: 112,
};

export type ShowState = 'enter' | 'waiting' | 'playing' | 'ready';
