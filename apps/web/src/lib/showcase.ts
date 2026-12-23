// The brand shown inside the phones on the landing page: Hopsira's own. One place to change it.
// A venue's own colours and logo would go in a second ShowcaseBrand like this one.
/** How a venue dresses the guest screen. */
export type ShowcaseBrand = {
  name: string;
  color: string;
  onColor: string;
  dark: string;
  /** Colour of the round badge in the middle of the waiting screen. */
  disc: string;
  stripes: boolean;
  /** Headings and buttons in heavy capitals (a venue's choice) or in sentence case (Hopsira). */
  caps: boolean;
  logo: string | null;
  /** Small symbol for the round badge, or null to show the name there. */
  mark: string | null;
  font: string;
  orderNumber: number;
};

// Hopsira's own look: the guest page as it appears before a venue adds its branding.
// Logo files are copies from brand/logo.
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

/** The brand the story section and the feature cards use. */
export const SHOWCASE_BRAND = HOPSIRA_BRAND;

export type ShowState = 'enter' | 'waiting' | 'playing' | 'ready';
