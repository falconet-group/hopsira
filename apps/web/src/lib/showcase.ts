// The example venue shown inside the phone on the landing page. One place to change it.
// Only the name appears, as text: no logo artwork is drawn here. A real logo file goes in
// when the brand owner supplies one (see docs/STATUS.md, "Waiting on the founders").
export const SHOWCASE_BRAND = {
  name: 'KFC',
  // Colours and the red-and-white stripes follow the brand board the founders supplied (16 Dec 2026).
  color: '#e4002b',
  onColor: '#ffffff',
  dark: '#000000',
  stripes: true,
  /** Example order number shown on the screens. */
  orderNumber: 112,
} as const;

export type ShowState = 'enter' | 'waiting' | 'playing' | 'ready';
