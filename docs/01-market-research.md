# 1. Market research

Research date: 15 December 2026. Sources are listed at the end. Figures marked *(unverified)* come from secondary sources and should be checked before they go into a pitch deck.

## 1.1 The problem

In counter-service venues (coffee shops, burger and döner counters, food courts, bakeries, dessert shops) the guest orders, pays, and then has to be told when the order is ready. Venues solve this in three ways today:

| Method | What goes wrong |
|---|---|
| Shouting the name or number | Noisy, guests crowd the counter, missed calls, orders go cold |
| Pager / buzzer discs | Upfront hardware cost, discs get lost or broken, batteries die, the venue runs out at peak |
| Number screen above the counter | Guest must stay in line of sight, no use on a terrace or upper floor |

Every guest already carries a charged device that can ring and vibrate. The product is the software that turns it into the pager.

## 1.2 Reference business: Dorak (Jordan)

Source: dorakjo.com and @dorak.jo (1,603 followers at research date).

- **Positioning:** "The customer sits down, and his phone calls him." Sold as a replacement for pager devices for restaurants and cafes. No devices, no app, set up in 5 minutes.
- **Guest flow:** scan the QR poster on the counter, the order page opens in the browser with the order number and an estimated time, the phone rings and vibrates with a "your order is ready, come to the counter, number 112" screen. After pickup, a button opens the venue's Google review page.
- **Staff flow:** one tap on "Ready". Staff see which guests are following on their phone and call the rest the old way. Staff devices are paired with a link code.
- **POS:** connects to the existing POS. Where that is not possible, a small device sits beside the cashier, supplied at cost.
- **Venue branding:** logo, colours, a waiting animation made from the venue's food, custom ready screen.
- **Languages on the guest page:** Arabic, English, Turkish.
- **Owner dashboard:** orders per day/week/month, average preparation time, share ready on time, QR scan rate, peak hours, all branches in one view, Excel export.
- **Pricing:** 20 JOD per month (about 28 USD) or 150 JOD per year (about 212 USD). First month free, no contract, no installation fee. One plan, everything unlimited.
- **Sales and support:** WhatsApp-first. The team installs the poster, configures and tests on site, same day.
- **Named customers:** Selected, Kayzer, Buffalo Wings (4 branches), Berlin.
- **Technical note worth copying:** the site says alerts work on Android with the screen off, and on iPhone the page keeps the screen awake. This is how they avoid the iOS web-push limitation (see 1.6).

**What Dorak proves:** venues will pay roughly 20-30 USD a month for this single job, a hands-on WhatsApp sales motion works, and the Google-review button is a strong secondary selling point.

## 1.3 Pricing reference: QRtake

Source: qrtake.com/en.

- **Positioning:** privacy-first order-ready alerts. No customer app, sign-up, phone number or email stored. Order history deleted after 30 days.
- **Three ways to start an order:** guest types the order number after scanning a sign; POS prints a per-order QR on the receipt (REST API); or the guest shows their own QR and staff scan it (food halls).
- **Claims:** 20,000+ alerts sent, under 500 ms from "Mark Ready" to the guest screen.

| Plan | Price | Locations | Orders/day | Staff devices | Support |
|---|---|---|---|---|---|
| Free | €0 | 1 | 50 | 1 | Email |
| Basic | €19/month | 1 | 250 | 2 | Email |
| Pro (most popular) | €49/month | 1 | 1,000 | 10 | Priority |
| Enterprise | Custom | Multiple | Custom | Custom | Priority + SLA + onboarding |

All tiers list POS integration (API), branding, white-labelling and analytics. The page shows a second, higher figure beside Basic (€29) and Pro (€99) with no label. It reads as a struck-through list price, with €19 and €49 as the current prices. This needs a visual check before we publish our own table (see open decisions).

Counting rule: an order counts once, at its first Ready or cancel alert, however many guests follow it.

## 1.4 Turkish market size

| Measure | Figure | Source quality |
|---|---|---|
| Restaurant enterprises | 196,424 | TÜİK 2025, reported by Horecatrend *(unverified)* |
| Cafe and bar enterprises | 70,994 | Same |
| Total food and beverage enterprises | 289,755, about 1.22 million employees | Same |
| Registered F&B workplaces with at least one insured employee | 158,725 in 2025, up from 62,384 in 2010 | TÜİK, reported by Milli Gazete *(unverified)* |
| Registered F&B businesses, trade body estimate | about 300,000 | TÜRES, definition unclear |

**Sizing logic (assumptions, to be tested):**

- Total venues (TAM base): about 267,000 restaurants plus cafes.
- Counter-service or hybrid venues where an order-ready call is relevant: assume 25-35%, so roughly 65,000-95,000 venues.
- Reachable in the first three years (big cities, chains, malls, university districts): assume 15,000-20,000 venues.
- At a blended €25 per paying venue per month, 1,000 paying venues is €300,000 ARR; 5,000 is €1.5 million ARR.

The 25-35% share is our estimate. The first field task is to count counter-service venues in two or three target districts to replace it with a measured number.

**Why now:** the sector has more than doubled in registered workplaces since 2010, coffee chains and self-service formats are growing, and margins are under pressure from rising costs, which makes a cheap replacement for pager hardware easier to sell than a new cost line.

## 1.5 Competitors in Türkiye

| Type | Examples | How they compare |
|---|---|---|
| Pager hardware sellers | Imported buzzer sets sold online and by restaurant equipment dealers | One-off cost, familiar. Loses on lost discs, batteries, peak capacity. Main thing we replace. |
| QR menu and table-ordering suites | Masama, LEO QR Menü, QRİşletme, Callbell, SELF'S QR, VOKO, Masadan Sipariş Ver | Broad products (menu, ordering, waiter call). Order-ready alerts are a side feature or absent. |
| QR menu with a ready alert | WOWBS Digital | Closest functional overlap: order number plus phone sound and vibration when the kitchen marks ready. Bundled into a full ordering suite. |
| POS vendors | Adisyo, SambaPOS, Menulux, robotPOS, Simpra and others | Could add the feature. More likely partners than rivals in the first years. |
| International | QRtake, Dorak | QRtake is English-only and self-serve. Dorak already offers a Turkish guest page but has no Turkish sales presence that we found. |

**Read of the field:** nobody we found in Türkiye sells "the pager replacement" as a single, simple, cheap product. The suites are harder to adopt because they ask the venue to change how it takes orders. Hopsira asks for nothing except a poster and one tap.

## 1.6 Technical and legal constraints found in research

- **iPhone web push.** Safari only delivers web push notifications to sites the user has added to the home screen. A guest who just scans a QR will not get a background push on iOS. Workable answers: keep the page awake with sound and vibration (Dorak's approach), offer WhatsApp or SMS as a fallback channel, or show an Add-to-Wallet style pass. This drives a core product decision (see product plan).
- **KVKK.** If we store no phone number or identity, the compliance burden is light. A WhatsApp or SMS fallback means processing phone numbers, which needs a clear notice, a lawful basis, short retention, and a data processing agreement with each venue.
- **Commercial messages.** An order-ready message is transactional. Any promotional message (campaigns, loyalty) by SMS or similar needs prior consent and İYS registration. Keep the two strictly separate.
- **Google reviews.** Asking every guest for a review is allowed. Filtering so that only happy guests are sent to Google ("review gating") breaks Google's policy. Offer the review button to everyone.
- **Invoicing and payments.** Subscriptions billed to Turkish businesses need e-Arşiv or e-Fatura invoices and a local payment provider that supports recurring card payments.

## 1.7 Risks

| Risk | Likelihood | Response |
|---|---|---|
| A POS or QR-menu vendor adds the same feature for free | Medium | Be the easiest standalone, then become their integration partner. Move fast on chains. |
| iOS alert reliability disappoints venues | High if ignored | Wake-lock page with sound as baseline, WhatsApp fallback as paid add-on, always keep the on-screen number board. |
| Guests do not scan | Medium | Counter poster, cashier script, receipt QR, and show the venue its scan rate so staff are coached. Dorak's sample dashboard shows a scan rate above 80% *(illustrative figure from their site)*. |
| Euro pricing feels expensive in lira | Medium | Decide the lira price list deliberately (see open decisions). Annual discount. Free tier for small venues. |
| Dorak enters Türkiye | Low to medium | Local brand, local POS integrations, Turkish support, speed. |
| Name or brand conflict | Unknown | Trademark search at TÜRKPATENT and domain check before spending on print. |

## Sources

- Dorak: https://dorakjo.com and https://www.instagram.com/dorak.jo/
- QRtake: https://qrtake.com/en
- Hopsira Instagram: https://www.instagram.com/hopsira.tr/
- Horecatrend, restaurant counts: https://www.horecatrend.com/2026/10/30/turkiyedeki-restoran-sayisi/
- Milli Gazete, registered workplaces: https://www.milligazete.com.tr/turkiyede-kayitli-yeme-icme-is-yeri-sayisi-2010-yilinda-62-bin-iken-2025te-159-bine-cikti
- TÜRES estimate, reported by CNBC-e: https://www.cnbce.com/haberler/restoran-isletmecilerinden-yeni-cagri-her-onune-gelenin-lokanta-ve-kafe-acmasi-yasaklanmali-h20442
- Turkish QR suites: https://masama.com.tr/ , https://menu.wowbsdigital.com/ , https://leoqrmenu.com.tr/ , https://qrisletme.com/ , https://www.callbell.net/ , https://selfsqr.com/ , https://vokopro.com/ , https://masadansiparisver.com/
