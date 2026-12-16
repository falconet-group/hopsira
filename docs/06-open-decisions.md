# 6. Open decisions

Things only the founders can decide, in rough order of urgency.

## Decided (16 December 2026)

Recorded in full in [`spec/01-product-requirements.md`](spec/01-product-requirements.md) §1.

| # | Decision |
|---|---|
| 1 | Price currency: Turkish lira, VAT on top, reviewed quarterly |
| — | Prices: QRtake's converted to lira: Ücretsiz 0 TL, Başlangıç 1,049 TL, Pro 2,699 TL per month, Kurumsal by quote (TCMB rate 15.12.2026) |
| 3 | Annual plan: pay 10 months for 12 (proposal kept in the approved spec) |
| 11 | Wordmark typeface: closed. The one-word logo is built from Manrope 770 outlines |
| — | Own POS integrates with the venue's ÖKC; Hopsira is never the fiscal record |
| — | Standalone Hopsira Çağrı is the entry product; the POS is the upgrade |
| — | Hopsira takes no payments; guests pay at the till as today |
| — | Apple Wallet: each venue uses its own Apple Developer account |
| — | Languages: Turkish, English, Arabic, Russian, German |
| — | First phase: landing page with a live demo, then Çağrı |
| — | Budget for paid services: up to €500 a month |
| — | Staff sign-in: e-mail and password for owners and managers, PIN on a paired device for staff |
| — | Stack: TypeScript, SvelteKit, Fastify, PostgreSQL, Redis, SSE and WebSocket, Web Push |
| — | Headline game: Four in a Row, built first |

Still open from the table below: 2 (no longer needed: prices are set), 4, 5, 6, 7, 8, 9, 10, 12, plus hosting and domain.

## Original list

| # | Decision | Options | Recommendation |
|---|---|---|---|
| 1 | Price currency | Euro as on QRtake, or a lira list | Lira list pegged to €19 / €49, reviewed quarterly, VAT added on top |
| 2 | QRtake's second price | QRtake shows €29 next to €19 and €99 next to €49 with no label | Open qrtake.com/en and check whether the higher figures are struck through. If yes, we can use the same launch-price framing |
| 3 | Annual plan | None, or pay 10 months for 12 | Pay 10 for 12 |
| 4 | Free plan shape | Free forever at 50 orders a day (QRtake) or a free first month (Dorak) | Free forever. It is the growth engine and the cost to serve is close to zero |
| 5 | First city and district | Istanbul, Izmir, Ankara, Antalya | Where a founder can walk into venues every week |
| 6 | Who builds the product | A founder, a hired developer, or an agency | Drives the whole cost plan |
| 7 | Company type and timing | Şahıs or limited company, now or after the pilot | Ask an accountant; invoices are needed before the first paid venue |
| 8 | Name and trademark | Check "Hopsira" at TÜRKPATENT in the software and advertising classes, and secure hopsira.com and hopsira.com.tr | Do this before printing anything |
| 9 | WhatsApp alerts | Launch feature or later add-on | Later add-on, but design for it from day one |
| 10 | Launch offer | 60 days free for the first 20 venues, or none | Useful for pilots; decide before the pricing post goes out |
| 11 | Wordmark typeface | The logo board's "Colors & Font" section was cut off in the reference image | Tell us the font so the wordmark can be rebuilt as a true vector. Manrope is used as the working brand typeface until then |
| 12 | Scope beyond food | Stay cafes and restaurants, or also barbers, pharmacies, clinics | Stay focused for the first year |

## Facts still to verify

- TÜİK and TÜRES venue counts are quoted from news sites. Pull the original tables before using them in a pitch.
- Share of venues that are counter-service: our 25-35% is a guess. Count venues in the launch district.
- iPhone alert behaviour: test the wake-lock page with sound on real iPhones in a noisy cafe before promising anything.
- Competitor prices in Türkiye were not published on the sites we found. Call two or three as a customer.
- Dorak's reach and revenue are unknown. Their site names four customers.
