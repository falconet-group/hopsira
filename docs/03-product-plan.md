# 3. Product plan

> **Superseded in part (16 December 2026).** The founders approved the platform specification in [`docs/spec/`](spec/). Where this document and the spec disagree, the spec wins. The conflicts are listed in [`09-discovery-report.md`](09-discovery-report.md) §2.


## 3.1 Core flow (same job Dorak does)

**Guest**

1. Orders and pays at the counter as usual.
2. Scans the Hopsira QR on the counter poster or on the receipt. A web page opens. No app, no sign-up.
3. Sees the order number, the venue's branding and an estimated wait.
4. When staff tap Ready, the phone rings, vibrates and shows "Hop! Sıran geldi. Sipariş no 112".
5. After pickup, sees a "How was it? Rate us on Google" button.

**Staff**

1. Open the staff screen on any phone, tablet or till computer. Devices pair with a short code.
2. See open orders as large tiles. One tap marks an order Ready. A second tap marks it Collected.
3. A marker shows which guests are following on their phone. The rest are called the old way.

**Owner**

Opens the dashboard on a phone or computer: orders today, average preparation time, share ready on time, scan rate, peak hours, branches side by side, Excel export.

## 3.2 How an order gets linked to a phone

Three modes, in the order we build them:

| Mode | How it works | Needs |
|---|---|---|
| A. Typed number | Guest scans the counter QR and types the number from the receipt | Nothing. Works on day one in any venue |
| B. Staff-issued number | Staff tap "New order" and Hopsira issues the next number; the guest scans a QR shown on the staff screen | A staff device at the till |
| C. Receipt QR from POS | The POS prints a per-order QR on the receipt; scanning it links the order with no typing | POS integration |

Mode A is the MVP because it removes every dependency. Mode C is the best experience and the reason to pursue POS partnerships.

## 3.3 The alert has to be reliable

This is the product. If the phone does not ring, nothing else matters.

| Layer | What it does | Limits |
|---|---|---|
| 1. Live page | The open page receives the Ready event in real time, plays a sound, vibrates (Android) and shows a full-screen card. The page asks the phone to stay awake while waiting | Needs the page left open. iPhones do not vibrate from web pages |
| 2. Web push | On Android and desktop, a system notification arrives even if the page is in the background | On iPhone, web push only works for sites added to the home screen, so we cannot rely on it |
| 3. WhatsApp or SMS (paid add-on) | Guest opts in with a phone number, gets a message when ready | Costs money per message, brings KVKK duties |
| 4. Fallback | Staff screen shows who has not acknowledged after 60 seconds so they can call the number. Optional TV number board | None |

Rule: layer 1 and layer 4 ship in the MVP. Layer 2 ships with it on Android. Layer 3 is the first paid add-on.

## 3.4 MVP scope (target: 6-8 weeks of build)

In:

- Venue sign-up, one location, branding (logo, colour).
- Printable QR poster and table card generated from our templates.
- Guest page in Turkish and English, mode A.
- Staff screen with Ready and Collected, device pairing by code.
- Live alert with sound, vibration, wake lock and a full-screen ready card.
- Google review button.
- Basic dashboard: order count, average preparation time, scan count.
- Plan limits (orders per day, devices) and a manual upgrade path.

Out for now: POS integrations, WhatsApp, waitlist mode, TV board, multi-branch, payments inside the product (invoice manually for the first venues).

## 3.5 Hopsira's own features (beyond Dorak and QRtake)

| Feature | What it adds | Phase |
|---|---|---|
| **WhatsApp alert fallback** | Certainty on iPhones. WhatsApp is the default messaging app in Türkiye, so opt-in is natural | 2 |
| **Tourist-ready guest page** | Turkish, English, Arabic, Russian and German, picked automatically from the phone's language. Matters in Istanbul, Antalya, Izmir, Bodrum | 2 |
| **Waitlist ("sıra") mode** | For table restaurants: the guest joins the queue by QR, sees their place and estimated wait, gets called when a table is free. Fits the name: hop, sıra | 3 |
| **TV number board** | A browser page for the screen above the counter showing preparing and ready numbers, for guests who do not scan | 2 |
| **Live queue position and honest wait time** | "3 orders ahead of you, about 4 minutes", calculated from the venue's real preparation times | 2 |
| **"I'm on my way" tap** | Guest confirms they saw the alert, so staff know not to call again | 2 |
| **While-you-wait panel** | The venue's menu highlights, today's offer, Wi-Fi password, Instagram link. The waiting minute becomes the venue's own advertising space | 2 |
| **Digital stamp card** | Every collected order adds a stamp, kept in the browser, no account. Tenth coffee free | 3 |
| **Private feedback note** | Besides the Google button, any guest can send the owner a private note. Shown to everyone, never used to filter who sees the Google button | 3 |
| **Turkish POS integrations** | Receipt QR and automatic Ready from the systems venues already run | 3 |
| **Courier pickup lane** | Delivery couriers scan the same QR and wait outside until their order is ready | 3 |
| **Staff performance view** | Preparation time by hour and by station, with a daily summary sent to the owner on WhatsApp | 3 |
| **Kiosk and self-order hook** | An open API and webhook so kiosks and ordering apps can raise Hopsira alerts | 3 |

## 3.6 Architecture

Recommendation: one web application, no native apps.

| Part | Choice | Reason |
|---|---|---|
| Guest page | Lightweight web page, installable as a PWA, served from the edge | Must open in under a second on mobile data |
| Staff and owner apps | Web app (same codebase), installable PWA | Runs on any device the venue already owns |
| Backend | TypeScript API with a Postgres database | Small team, one language end to end |
| Realtime | WebSocket or server-sent events channel per order, with reconnect and a polling fallback | The alert path must survive flaky cafe Wi-Fi |
| Push | Web Push for Android and desktop | Free, no app store |
| Messaging add-on | WhatsApp Business API through a provider, SMS as backup | Paid layer |
| Hosting | Managed platform in an EU region | Low latency to Türkiye, simple operations |
| Billing | Turkish payment provider with recurring card billing, e-Arşiv invoice integration | Local cards and legal invoices |

Design rules:

- **Privacy by default.** No account, name or phone number for the basic flow. An order record holds a number, timestamps and an anonymous browser token. Delete order records after 30 days; keep only aggregated statistics.
- **Phone numbers only when the guest asks for WhatsApp/SMS**, with a clear notice, used once, deleted when the order closes.
- **Fail visibly.** If the guest page loses its connection, it says so and tells the guest to watch the counter. Silent failure is the worst outcome.
- **Load target:** a lunch rush across thousands of venues is small traffic. The hard part is reliability on bad networks, not scale.

## 3.7 Roadmap

| Phase | Timing | Outcome |
|---|---|---|
| 0. Foundations | Weeks 1-2 | Brand, domain, company and trademark checks, landing page with waitlist form, 10 venue interviews |
| 1. MVP | Weeks 3-10 | Scope in 3.4, running in 5 pilot venues |
| 2. Pilot and polish | Months 3-4 | 30 venues in one or two districts, TV board, languages, queue position, WhatsApp add-on, self-serve billing |
| 3. Growth features | Months 5-8 | First POS integration, multi-branch, waitlist mode, stamp card, API |
| 4. Scale | Months 9-12 | Chains and food courts, partner channel, second city |

## 3.8 What we measure

| Metric | Why |
|---|---|
| Scan rate (scans ÷ orders) | Tells us if guests actually use it. Below 40% means the poster, the script or the flow is wrong |
| Alert-to-pickup time | The venue's real benefit |
| Unacknowledged alerts | Reliability of the alert path, split by iPhone and Android |
| Weekly active venues | Whether venues keep it switched on after the novelty |
| Free to paid conversion, churn | The business model |
| Google review taps per 100 orders | The secondary selling point |
