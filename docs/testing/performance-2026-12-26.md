# Performance and device check, 26 Dec 2026

Measured on one Windows PC against the production build with a throwaway database, before and
after the changes on branch `claude/perf-and-cleanup`. No design, copy or feature was changed.

How to repeat: `node scripts/route-sizes.mjs`, `CAFE=<slug> node scripts/lighthouse.mjs <web url>`
(add `PRESET=desktop` for desktop), `node scripts/api-timings.mjs <api url>`.

## What was changed

| Change | Where | Effect |
|---|---|---|
| Validation library (Zod) no longer ships in every page's first download | `packages/contracts/src/constants.ts`, `@hopsira/games/registry`, web imports | About 60 KB less JavaScript (14 KB compressed) on every page |
| Buzzer light and dashed progress ring spin as their own layer | `Compare.svelte`, `VenueScreen.svelte` | The browser no longer recalculates the page layout on every frame |
| Endless animations pause while their section is off screen | `restOffscreen` in `lib/motion.ts`, used on the landing page | Idle landing page went from about 145 layout passes a second to about 1 |
| Fonts, images and icons get a one-day cache lifetime; error pages do not | `apps/web/server.js` | Repeat visits and page-to-page moves reuse them |
| Pages rendered on request (guest, staff, QR, cashier) are compressed | `apps/web/server.js` | Guest page HTML 42.6 KB to 8.9 KB on the wire |
| Guest order state reads the order once, not twice | `apps/api/src/modules/demo/routes.ts` | One database read less per poll |
| Unused font package removed | `apps/web/package.json` | Smaller install only |
| Fallbacks for older phones: `vh` before `svh`/`dvh`, plain colour before `color-mix` | six page/component files | Layout holds on iOS Safari before 15.4 and Chrome before 108 |

Tried and dropped: putting small style sheets inside the page. It painted the guest page
0.3 s earlier but its mobile score fell from 89 to 80 (five runs each), so it is not in.

## Download size per route (first load, JavaScript + CSS)

| Route | JS before (KB) | JS after (KB) | Compressed total before (KB) | Compressed total after (KB) |
|---|---|---|---|---|
| Landing | 251.5 | 190.1 | 94.0 | 80.4 |
| Guest game page | 215.8 | 153.4 | 81.5 | 67.4 |
| Guest order page | 208.5 | 146.0 | 80.1 | 66.1 |
| Guest games list | 200.9 | 138.5 | 76.9 | 62.9 |
| Cashier panel | 212.7 | 154.0 | 73.0 | 60.2 |
| Legal page | 196.0 | 134.4 | 67.8 | 54.1 |
| Staff demo page | 189.1 | 126.7 | 64.9 | 50.9 |
| Counter page | 189.0 | 126.5 | 64.8 | 50.7 |
| FAQ | 186.7 | 125.1 | 64.2 | 50.5 |
| Cafe QR page | 178.9 | 116.5 | 61.0 | 46.9 |

CSS is unchanged. Compressed means Brotli, as the server sends it.

## Lighthouse, mobile (slow 4G, 4x slower CPU, median of 3 runs)

| Page | Score before | Score after | LCP before | LCP after | Blocking before | Blocking after | Weight before | Weight after |
|---|---|---|---|---|---|---|---|---|
| Landing (TR) | 70 | 74 | 3.1 s | 3.6 s | 830 ms | 380 ms | 288 KiB | 271 KiB |
| Landing (EN) | 73 | 72 | 3.1 s | 2.8 s | 680 ms | 810 ms | 287 KiB | 270 KiB |
| Landing (AR) | 72 | 86 | 3.1 s | 2.8 s | 700 ms | 220 ms | 288 KiB | 271 KiB |
| KVKK notice | 85 | 89 | 2.8 s | 2.6 s | 330 ms | 270 ms | 140 KiB | 123 KiB |
| Guest order page | 86 | 88 | 3.3 s | 3.1 s | 220 ms | 170 ms | 213 KiB | 187 KiB |
| Guest games list | 86 | 89 | 3.1 s | 3.1 s | 210 ms | 130 ms | 205 KiB | 179 KiB |
| Guest game (2048) | 91 | 91 | 3.0 s | 3.1 s | 120 ms | 90 ms | 175 KiB | 157 KiB |
| Staff demo page | 85 | 88 | 2.8 s | 2.7 s | 350 ms | 300 ms | 140 KiB | 122 KiB |
| Cafe QR page | 91 | 90 | 2.5 s | 2.4 s | 260 ms | 300 ms | 133 KiB | 116 KiB |
| Cashier sign-in | 87 | 90 | 2.7 s | 2.6 s | 310 ms | 260 ms | 139 KiB | 124 KiB |

Read these with care. The landing page's mobile score moves by 10 to 20 points between runs
of the same build on this PC (three runs of the final build gave 73/74/81 for Turkish and
71/86/88 for Arabic; an earlier run of the same code gave 84, 87 and 79). So the landing page is
best described as "about the same, slightly better"; its score is held down by one long first
layout of a long, animated page, which was not changed. The inner pages are steadier and are a
few points better. Accessibility is 100 and best practices 100 on every page, before and after.
Layout shift is 0 everywhere except the cashier sign-in (0.018, unchanged).

## Lighthouse, desktop (median of 3 runs)

| Page | Score before | Score after |
|---|---|---|
| Landing TR / EN / AR | 92 / 93 / 94 | 92 / 93 / 92 |
| KVKK, guest pages, staff | 99 | 99 to 100 |
| Cafe QR page, cashier sign-in | 100 | 100 |

Unchanged, as expected: desktop was already fast. Still open: the landing page fails the
colour-contrast check on desktop in Turkish and English (accessibility 96). That is a design
matter and was left alone.

## Work the browser does on the landing page (phone size, 4x slower CPU)

| Measure | Before | After |
|---|---|---|
| Layout time in the first 4.5 s | 1.3 to 2.7 s | 0.4 to 0.8 s |
| Style time in the first 4.5 s | 0.9 to 1.2 s | 0.7 to 0.9 s |
| Layout passes per second while idle | about 145 | about 1 |
| Layout cost of the buzzer light alone | 62.5 ms every second | 0.3 ms every second |

This is the change a weak phone feels most: less heat and battery use while the page is open.

## API response times (200 calls in a row, local machine)

| Call | Median before | Median after | 95th pct before | 95th pct after |
|---|---|---|---|---|
| Health | 15.8 ms | 15.9 ms | 16.2 ms | 16.5 ms |
| Guest order state | 15.8 ms | 15.8 ms | 16.6 ms | 17.0 ms |
| Staff order state | 15.8 ms | 15.8 ms | 17.0 ms | 16.7 ms |
| Create order | 15.9 ms | 15.5 ms | 16.7 ms | 17.4 ms |
| Live stream, first bytes | 2.8 ms | 3.5 ms | 16.9 ms | 17.5 ms |
| Guest order state, 50 at once | 79.5 ms | 52.6 ms | 144.8 ms | 88.3 ms |

The 15.8 ms figures are the Windows timer step, not real server time, so one-at-a-time calls
cannot show a difference here. The 50-at-once figure is the meaningful one (about a third
faster), though it also varies from run to run. The API was never the slow part.

## Layout check in the browser

180 page views: 10 pages (landing, FAQ, KVKK, guest order page with loyalty card, games list,
2048, staff page, cafe QR page, cashier sign-in, cashier panel with orders) at 360x740,
430x932, 768x1024, 1024x768, 1366x768 and 1920x1080, each in Turkish, English and Arabic.

- No page scrolls sideways at any size. No console errors. Arabic pages all run right to left.
- Number fields (order number on the QR page, cashier PIN, cashier order number and minutes)
  ask for the number keypad (`inputmode="numeric"`).
- Touch targets: every main button is 40 px or taller. Smaller ones found, none changed because
  that would alter the design: three text links on the landing page about 21 px tall, footer
  and header links 33 to 38 px, "Delete my card" 30 px, the cashier's language and theme
  switches 36 px, the back chip on game pages 36 px.

## Dropped and slow connections (guest waiting page, 360 px phone)

The connection was cut at the network level (every open connection killed, new ones refused),
staff pressed Ready during the cut, then the connection came back.

| Case | Result |
|---|---|
| Normal connection | Rang 27 ms after Ready |
| Cut for 6 s | Rang 1.3 s after the connection came back |
| Cut for 45 s | Rang 3.3 s after the connection came back |
| Cut for 100 s | Rang 3.4 s after the connection came back |
| Slow 3G (400 ms delay, 400 kbit/s) | Page usable in 6.9 s; rang at once |
| Very slow 2G (800 ms delay, 100 kbit/s) | Page usable in 16.6 s; rang 1.3 s after Ready |

The page rang in every case. Not tested: a phone that is asleep or has the browser in the
background (the operating system decides that, not the page), and real mobile networks.

## Browser support, honestly

Nothing here was tested on a real old device; this comes from reading the code against
published support tables.

- Works fully: Chrome and Android WebView 111+, Safari and iOS 16.2+, current Firefox and Edge.
- iOS Safari 15.4 to 16.1 and Chrome 105 to 110: works; a few soft shadows that use
  `color-mix` are missing. The landing phone scenes size text with container units, which need
  Safari 16 / Chrome 105; below that those scenes fall back to default text sizes.
- iOS Safari before 15.4 (iPhone 6s-era phones on old iOS): full-height screens now fall back
  to `vh` (added in this work). The `:has()` rules and the Snake game's `.at()` do not work
  there; Snake would fail. Not fixed, since such phones are a very small share.
- Instagram and TikTok in-app browsers: they are the system WebView, so the rules above apply.
  Vibration and keeping the screen awake do not exist on iOS in any browser; the page already
  handles that and relies on sound and the full-screen card.
- The site sends many small files; the hosting proxy in front of it should speak HTTP/2 or
  newer so they load in parallel.

## Not done, and why

- **Reduced motion.** The site animates for everyone even when the device asks for less motion.
  That is a recorded founders' decision (`lib/motion.ts`, 16 Dec), so it was not reversed. Games
  and the ready card do honour the setting. Worth a second look: it is an accessibility point.
- Guest pages download the whole language file including landing-page text (about 25 KB).
  Splitting it touches every page's text loading, so it was left for a separate change.
- The landing page's first layout is the remaining cost on weak phones. Reducing it further
  means simplifying the animated scenes, which is a design decision.

## Checks run

Build passes. Type-check: 0 errors. Unit tests: 152 passed (88 games, 64 API). End-to-end:
54 passed; the 9 screenshot-only specs are skipped by design. One end-to-end test was adjusted
by one line: it now scrolls the buzzer light into view before checking that it turns, because
off-screen animations now pause.
