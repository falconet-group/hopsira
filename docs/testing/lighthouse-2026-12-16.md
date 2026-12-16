# Lighthouse · phase 0 · 16 December 2026

Command: `node scripts/lighthouse.mjs` against the production build (`apps/web/server.js` + API) on this PC.
Lighthouse 12.8.2, **mobile preset** (Moto G Power emulation, simulated slow 4G, 4× CPU slowdown),
installed Chrome 159 headless. Each page ran 3 times; the row shows the run with the median performance score.

| Page | Path | Perf (median) | Perf runs | A11y | Best pr. | SEO | FCP | LCP | TBT | CLS | Weight |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Landing (TR) | `/` | **97** | 91/97/98 | **100** | 100 | 100 | 1.6 s | 2.3 s | 70 ms | 0 | 134 KiB |
| Landing (EN) | `/en` | **98** | 98/98/98 | **100** | 100 | 100 | 1.6 s | 2.3 s | 30 ms | 0 | 133 KiB |
| Landing (AR, RTL) | `/ar` | **98** | 97/98/98 | **100** | 100 | 100 | 1.7 s | 2.3 s | 0 ms | 0 | 134 KiB |
| KVKK notice | `/kvkk` | **97** | 97/97/97 | **100** | 100 | 60* | 2.0 s | 2.2 s | 90 ms | 0 | 123 KiB |
| Guest demo page | `/demo/o/{token}` | **96** | 89/96/98 | **100** | 100 | 60* | 1.8 s | 2.3 s | 130 ms | 0 | 122 KiB |
| Staff demo page | `/demo/s/{token}` | **92** | 89/92/93 | **100** | 100 | 60* | 1.9 s | 2.4 s | 240 ms | 0 | 123 KiB |

Target (spec 14 §2): performance ≥ 90 and accessibility ≥ 95 on a throttled mobile run. **Met on every page by the median.**
Honest note: the first, cold run of the two demo pages scored 89 once each; later runs 92–98.

\* SEO 60 is intentional: the legal drafts and the per-order demo links carry `noindex` so search engines do not list them.

Weight includes the Manrope font subset (37 KB WOFF2, Latin + Turkish + Cyrillic). Each page loads only its own language catalogue.

Fixed during this run: grey-on-stone text (4.3:1) darkened, language button label now matches its visible text,
hreflang alternates only rendered once a public domain is set (`PUBLIC_SITE_ORIGIN`), meta descriptions on legal and demo pages.

Not measured here: a real low-end Android on real 4G. That belongs to the real-device checklist.
