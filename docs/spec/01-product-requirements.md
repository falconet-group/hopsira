# 01 · Product requirements

Source of truth: `docs/08-master-brief.md`. Research: `docs/research/`. Discovery report: `docs/09-discovery-report.md`.

Tags used in every spec file:

- **[R]** confirmed requirement (brief or founder decision)
- **[P]** proposal, not yet approved
- **[Q]** open question
- **[F]** researched fact; the source is in `docs/research/`

## 1. Founder decisions (16 December 2026)

These answer the brief's section 12 step 3. They are requirements from now on. [R]

| # | Question | Decision |
|---|---|---|
| D1 | Own POS: system of record or pair with a fiscal device | **Integrate with the venue's ÖKC.** Hopsira is never the fiscal record. The POS goes to paying venues only once one ÖKC vendor integration works |
| D2 | Standalone mode as the entry product | **Yes.** Hopsira Çağrı (standalone) ships first; Hopsira Kasa (POS) is the upgrade |
| D3 | Card payments | **None.** The guest pays at the till exactly as today. Hopsira processes no payments, online or in person. Kasa may record the payment *outcome* the ÖKC reports |
| D4 | Apple Wallet branding | **Each venue's own Apple Developer account.** Hopsira signs and updates passes as the venue's Service Provider. A web card is available to every guest regardless |
| D5 | Languages at launch | **Turkish, English, Arabic, Russian, German** on the guest page and the marketing site. Turkish first. Arabic is right-to-left |
| D6 | Pricing and currency | **Lira, per product, at QRtake's prices converted to TL:** Ücretsiz 0 TL, Başlangıç 1,049 TL, Pro 2,699 TL per month + VAT, Kurumsal by quote (rate and rule in `02-business-model.md` §3). Reviewed quarterly. Loyalty is a Pro feature; Kasa is a separate per-branch plan |
| D7 | First phase | **Landing page with a live demo first, then Çağrı** |
| D8 | Budget for paid services | **Up to €500 a month** during build and pilot. Each paid action still needs a separate yes |
| D9 | Hosting | **Decided (18 December 2026): one shared system for all venues**, kept apart by row-level security, not a server per venue. Start on **one VPS from a Türkiye-based provider**, move the database to its own machine as venues grow, and keep **nightly backups with a different provider**. Provider not chosen yet; renting needs a separate yes. Plan in `04-system-architecture.md` §10. The domain is a separate open item (D14) |
| D14 | Domain | **Open.** hopsira.com / hopsira.com.tr after a trademark check. Needed before the landing page goes public |
| D10 | Staff sign-in | **E-mail and password (optional TOTP) for owners and managers; personal PIN on a paired device for cashiers and kitchen staff; mandatory TOTP for Hopsira admins** |
| D11 | Stack | **Approved:** TypeScript modular monolith, SvelteKit, Fastify, PostgreSQL with row-level security, Redis, self-hosted SSE and WebSocket, Web Push |
| D12 | Plan approval | **Specification and phase plan approved** (16 December 2026) |
| D13 | Headline game | **Four in a Row** (the classic 7 × 6 drop-the-disc game) is the main game and is built first, in phase 3. Snake stays as the second game |

## 2. Products

| Product | What it is | Who pays | Phase |
|---|---|---|---|
| **Hopsira Çağrı** | Guest QR experience + staff screen + TV board + reviews. Works beside any till. Handles order numbers and statuses only, no items, no prices | Venue, monthly | 2 |
| **Hopsira Sadakat** (loyalty) | Stamp cards: web card for everyone, Apple Wallet where the venue has its own Apple account. Works with Çağrı or Kasa | Included in Pro and Kasa | 4 |
| **Hopsira Kasa** | Own POS: cashier, kitchen display, menu, reports. Integrated with the venue's ÖKC | Venue, per branch | 5 |
| **Platform admin** | Hopsira team console | — | 1 onward |
| **Marketing website** | Sells all of it | — | 0 (landing), 8 (full) |

Names are working names. [P]

## 3. Functional requirements

IDs are referenced from the other spec files and from tests.

### 3.1 Guest QR experience

| ID | Requirement | Tag |
|---|---|---|
| G-1 | Scanning a venue QR opens the branded guest page for that branch with its enabled features | R |
| G-2 | No app download, no sign-up, no name or phone number in the core flow | R |
| G-3 | Guest identifies the order by (a) scanning a signed per-order QR, (b) typing number + 2-character check code, or (c) typing the number alone where the venue allows it | R (security design), P (three methods) |
| G-4 | Orders are scoped to branch and business day; numbers may repeat across branches and days | R |
| G-5 | Clear messages for wrong, expired, cancelled and already-collected numbers | R |
| G-6 | Tracking screen shows logo, restaurant name, order number, status, estimated preparation time labelled as an estimate, countdown, expected ready time | R |
| G-7 | Statuses: Waiting, Preparing, Almost ready (optional per restaurant), Ready, Completed, Cancelled | R |
| G-8 | A guest can never change an order's status | R |
| G-9 | Ready takes over the screen with order number and pickup point, plays sound, vibrates where possible | R |
| G-10 | When the countdown reaches zero the screen changes to "Neredeyse hazır" with a soft sound; only Ready rings | P (founder agreed in principle) |
| G-11 | "Geliyorum" (I'm on my way) tap records acknowledgement; allowed only from a verified session | P |
| G-12 | Unlock button ("Sesi aç") unlocks audio and starts Wake Lock; honest guidance per platform | R (layers), P (wording) |
| G-13 | Web Push offered on Android; "Ana ekrana ekle" offered on iPhone for regulars | R (fallbacks) |
| G-14 | After Completed: thank-you, branding, Google review button for every guest, loyalty offer | R |
| G-14a | On the Ready takeover, "Geliyorum" closes the card and opens the branch's Google review page in a new tab, for every guest (no rating question first, no reward). The card says so under the button. Without a review link, "Geliyorum" only closes the card | R (founders, 16 Dec 2026) |
| G-15 | Guest page in TR, EN, AR (RTL), RU, DE; picked from the phone language, switchable | R |
| G-16 | Connection loss is shown in large type with "watch the board" guidance | P |
| G-17 | Games open from the tracking screen and never hide or delay Ready | R |

### 3.2 Games

| ID | Requirement | Tag |
|---|---|---|
| GM-1 | Game framework: a new game is a new module | R |
| GM-2 | Snake: touch and keyboard, score, restart, responsive board; second game, after Four in a Row | R (game), R D13 (order) |
| GM-3 | Four in a Row: the headline game; two players, real time, rematch, disconnect handling, Ready mid-game handling; computer opponent | R, R D13 |
| GM-4 | Four in a Row matching: room code shared between two phones at the same branch, computer opponent when alone; same-branch matchmaking later behind a flag | P |
| GM-5 | No free-text chat; preset emoji reactions only | R (no chat), P (emoji) |
| GM-6 | Tic-tac-toe, memory match | P |

### 3.3 Staff screen (Çağrı)

| ID | Requirement | Tag |
|---|---|---|
| S-1 | Pair a device by a short code issued in the dashboard | R |
| S-2 | Create an order: next number issued automatically, or typed to match the till receipt | P |
| S-3 | Large order tiles; one tap Ready, one tap Completed; cancel with confirmation | R |
| S-4 | Per order: how many guests follow it, whether a verified guest is following | R |
| S-5 | "Not acknowledged after 60 s" list | R |
| S-6 | Show the per-order QR for the guest to scan (screen turned to the guest, or customer display) | P |
| S-7 | Optional ticket printing with the per-order QR on a network ESC/POS printer | P |
| S-8 | Prep-time picker per order (defaults from branch settings and history) | P |
| S-9 | Scan a guest's loyalty card (camera) to link it to the order | R |

### 3.4 TV number board

| ID | Requirement | Tag |
|---|---|---|
| B-1 | Browser page listing Preparing and Ready numbers in large type, paired like a device | P |
| B-2 | Ready numbers stay for a configurable time (default 3 min) after Ready, then leave on Completed | P |

### 3.5 Loyalty

| ID | Requirement | Tag |
|---|---|---|
| L-1 | Card shows logo, restaurant name, loyalty identity (short code), stamps, stamps needed, reward | R |
| L-2 | Offered on the guest page; no name or phone needed | R |
| L-3 | Every stamp tied to one qualifying order; idempotent; one order never gives two stamps | R |
| L-4 | Cancel and refund reverse stamps; redemption recorded; manual corrections by authorised roles with audit | R |
| L-5 | Rules per restaurant: stamps needed, reward text, qualifying rule | R |
| L-6 | Linking order and card: cashier scans card (primary), per-order claim from a verified guest session (fallback). Scanning the venue QR never identifies a returning guest | R |
| L-7 | Web card on every phone; Apple Wallet pass where the venue has connected its own Apple account | R (D4) |
| L-8 | Google Wallet behind a feature flag; off in Türkiye until available | P |
| L-9 | Location relevance on Apple passes (up to 10 branch locations, `relevantText`); never marketed as a reminder | P |

### 3.6 Kasa (POS) and kitchen display

Full detail in `07-pos-specification.md`.

| ID | Requirement | Tag |
|---|---|---|
| K-1 | Cashier: open order, products, quantities, modifiers, extras, authorised discounts, order number | R |
| K-2 | Payment is taken on the ÖKC; Kasa sends the sale and records the ÖKC result | R (D1, D3) |
| K-3 | Active orders view, status changes, Ready, Complete, cancel, refund by permission, automatic stamps | R |
| K-4 | Kitchen display: incoming orders, details, elapsed vs target time, Ready, delay highlighting | R |
| K-5 | Works offline for order taking and kitchen flow; syncs on reconnect | R |
| K-6 | Kasa may be sold to a venue only when its ÖKC model is supported by a working integration | R (D1) |

### 3.7 Restaurant dashboard

| ID | Requirement | Tag |
|---|---|---|
| M-1 | Branches, employees, roles, devices | R |
| M-2 | Branding: logo, colours, waiting message, pickup point text per branch | R |
| M-3 | Review link per branch | R |
| M-4 | Loyalty programme settings, guest card list (no personal data), manual stamp corrections | R |
| M-5 | Menu, categories, products, images, prices, modifiers, discounts, taxes (Kasa) | R |
| M-6 | Preparation-time settings | R |
| M-7 | Reports listed in `07-pos-specification.md` §8; CSV and Excel export | R |
| M-8 | QR poster and table card generation from brand templates | R (from 03) |
| M-9 | Apple Wallet connection wizard (venue's own account) | R (D4) |

### 3.8 Platform admin

| ID | Requirement | Tag |
|---|---|---|
| A-1 | Create and manage restaurant accounts, plans, subscriptions, branches | R |
| A-2 | Usage per restaurant; suspension and reactivation | R |
| A-3 | Support requests | R |
| A-4 | Feature flags per restaurant and global | R |
| A-5 | System health: alert delivery rates by platform, real-time connections, errors, queues | R |
| A-6 | Impersonation for support only with a reason, time-limited, read-only by default, fully audited | P |

### 3.9 Marketing website

| ID | Requirement | Tag |
|---|---|---|
| W-1 | TR first; EN, AR, RU, DE | R (D5) |
| W-2 | Sections: hero with demo and one CTA, how it works, interactive phone mockup (waiting, game, Ready, loyalty card), benefits, POS and KDS, loyalty and wallets, dashboard, pricing, FAQ, final conversion | R |
| W-3 | Live "make your phone ring" demo with no sign-up | R (from 07) |
| W-4 | Demo request form with KVKK notice; WhatsApp CTA | R |
| W-5 | Fast on a cheap Android phone, SEO basics, accessible, works without video | R |
| W-6 | No invented customers, testimonials, logos or numbers | R |
| W-7 | KVKK notice, privacy, cookies, terms as drafts marked for a lawyer | R |

## 4. Non-functional requirements

| ID | Requirement | Target |
|---|---|---|
| N-1 | Ready event delivery to an open guest page | p95 under 1 s from tap to sound on 4G [P] |
| N-2 | Guest page first load on a low-end Android on 4G | Under 2 s to interactive; guest bundle under 80 KB gzipped JS [P] |
| N-3 | Availability of the alert path | 99.9 % monthly [P] |
| N-4 | Tenant isolation | No cross-tenant read or write, enforced in the app and in Postgres RLS [R] |
| N-5 | Accessibility | WCAG 2.2 AA on every surface [R] |
| N-6 | Files under 500 lines | [R] |
| N-7 | No secrets in the repo; `.env.example` only | [R] |
| N-8 | Personal data minimal; none in the core guest flow | [R] |

## 5. Out of scope

Payments of any kind inside Hopsira (D3). Hopsira as fiscal record (D1). Native apps. Free-text chat. Background geofencing from the web. Sponsored waiting screens. Courier lane, waitlist mode: later proposals, not specified here. [R/P]

## 6. Open questions

| # | Question | Who answers |
|---|---|---|
| Q1 | Is Çağrı (numbers and statuses only, no prices) outside VUK 483's "order or sales software" duty? Get it in writing | Mali müşavir |
| Q2 | Remaining fiscal questions in `research/research-turkiye-pos.md` §9 | Mali müşavir |
| Q3 | Service Provider agreement wording between Hopsira and a venue for Apple passes | Lawyer |
| Q4 | ~~Hosting region~~ Answered: D9, servers in Türkiye. Still open: KVKK transfer route for foreign services that touch personal data (Apple and Google push and wallet, e-mail, error tracking) | Lawyer |
| Q5 | ~~Exact lira prices~~ Answered: D6 | — |
| Q6 | First ÖKC vendor to partner with | Founders after vendor talks |
| Q7 | Brand name of the three products | Founders |
