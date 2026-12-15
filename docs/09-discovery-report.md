# Hopsira discovery report

Date: 16 December 2026. Input: `docs/08-master-brief.md` (section 12, steps 1 and 2).
Status: **for founder review.** Nothing here is approved yet. No production code has been written.

Every statement carries a tag:

- **[R]** confirmed requirement (from the master brief)
- **[P]** my proposal
- **[Q]** open question
- **[F]** researched fact, with the source in `docs/research/`

Research notes, with a URL for every claim:

| File | Covers |
|---|---|
| [research/research-notifications.md](research/research-notifications.md) | Web push, audio, vibration, wake lock, background behaviour, real-time transport (brief 4.3) |
| [research/research-wallets.md](research/research-wallets.md) | Apple PassKit, Google Wallet, location relevance, costs (brief 4.5, 4.6) |
| [research/research-turkiye-pos.md](research/research-turkiye-pos.md) | ÖKC, e-Adisyon, e-Fatura, e-Arşiv, payments law, PCI, hardware, KVKK, İYS (brief 4.7) |
| [research/research-dorakjo.md](research/research-dorakjo.md) | The reference product (brief 3) |

---

## 1. The five findings that change the plan

1. **Hopsira cannot be the fiscal system of record, and an order or sales program that is not integrated with the venue's fiscal cash register exposes Hopsira itself to fines.** VUK 483 requires order and sales software to work connected to the YN ÖKC (the GİB-approved cash register), and VUK mükerrer 355/12 fines whoever *supplies* such software without that link. The research puts the fine at about 200,000 TL per finding (2024 figure), capped at 20 million TL a year. [F] So the cashier POS in brief 4.7 cannot go to paying venues until it is integrated with at least one ÖKC family. That integration needs a partnership with each device vendor (Pavo, Beko/Token, Hugin, PAX, Ingenico and others). No public developer portals were found. [F]
2. **On a locked iPhone, a normal web page cannot ring.** The only background path on iOS is Web Push, which needs the guest to add the site to the Home Screen and allow notifications. Even then, the notification cannot play a custom sound or vibrate. iPhones never vibrate from the web. [F] The "keep the page open and the screen on" approach (Dorak's) remains the default, and the product must say so honestly.
3. **Apple's terms conflict with one Hopsira certificate signing every restaurant's branded wallet card.** Apple's developer agreement allows passes "under Your own trademark or brand" only and forbids signing a third party's pass. [F] The compliant routes are a Hopsira-branded card, or each restaurant holding its own Apple Developer account with Hopsira as its service provider. This needs a decision and legal review.
4. **Google Wallet is not listed as available in Türkiye.** [F] Most guests in Türkiye are on Android, so most guests may not be able to save a Google Wallet pass. The loyalty card needs a web-card fallback that works with no wallet at all.
5. **Location reminders are weaker than the brief hopes.** Apple only *surfaces the pass on the Lock Screen* near a saved location. It sends no notification, and users can switch it off per pass. Google has supported nearby geofence notifications again since October 2025, but Google sets the radius and text, and the guest must give Google Wallet precise, always-on location. Since Google Wallet is not available in Türkiye, the Google side does not help at launch. [F]

---

## 2. Conflicts between the brief and the existing documents

The brief wins where they disagree. [R] I have not edited the older documents; they get updated only after approval.

| # | Existing document says | Brief says | Proposed resolution [P] |
|---|---|---|---|
| C1 | README, 01 §1.5, 02 §2.3, 04 §4.1 and §4.6: Hopsira changes nothing about how the venue takes orders ("asks for nothing except a poster and one tap") | Own POS and kitchen display | Two products under one brand: **Hopsira Çağrı** (standalone, changes nothing) and **Hopsira Kasa** (POS, ÖKC-integrated). Marketing has to say which one it is talking about |
| C2 | 03 §3.4 MVP excludes POS, payments and multi-branch | POS in phase 3; multi-tenant with branches from phase 1 | Data model is branch-aware from day one; the UI starts single-branch |
| C3 | 03 §3.1 statuses: open → Ready → Collected | Waiting, Preparing, Almost ready, Ready, Completed, Cancelled | Adopt the brief's statuses. "Collected" becomes Completed |
| C4 | 03 §3.2 Mode A (typed number) is the MVP and "removes every dependency" | Order-number security needs a real design | Keep typed numbers, but with branch-and-day scope, rate limits and a reduced view. Prefer a per-order QR (section 9) |
| C5 | 03 §3.5 stamp card "kept in the browser, no account" | Wallet pass, POS-awarded, idempotent, reversible, audited | Server-side loyalty ledger. The browser only remembers the card token |
| C6 | 03 §3.6 deletes order records after 30 days | Monthly reports, refunds that reverse stamps, audit trail | Split retention: guest-session data for 30 days; orders and the stamp ledger for as long as reports and audit need them (proposed: 2 years, to be confirmed with the müşavir) |
| C7 | 02 §2.4 plan limits on orders per day, counted at the first Ready | A POS | A till must never refuse a sale because of a plan limit. POS plans get soft limits (warn, then upsell) |
| C8 | 01 §1.7, 02 §2.5 and §2.9: POS vendors are partners and a sales channel; integrations are the moat | Own POS competes with Adisyo, SambaPOS, Simpra, Menulux | Keep the public integration API anyway. It lets Çağrı run beside any POS and keeps the partner channel open |
| C9 | 05: cost to serve under €1 per venue; €10–15k bootstrap; 03: a 6–8 week MVP | Full platform | Re-cost after approval. New costs include Apple ($99/yr or more), ÖKC vendor partnerships, an e-document integrator, POS support load and legal review. The build is now months, not weeks |
| C10 | 03 §3.7: stamp card and POS integration both in phase 3 | Loyalty in phase 5, POS in phase 3 | New order in section 12 |
| C11 | `brand/kit/brand-guidelines.html` says "Use the horizontal lockup first" (symbol beside the wordmark) | One-word logo; never an h icon beside the word | Update the guidelines page after approval (in another session's lane: brand work) |
| C12 | 06 #11: wordmark typeface still open | One-word logo built from Manrope 770 outlines | Close #11 after approval |
| C13 | 07 build prompt | Replaced by 08 | Mark 07 as superseded |
| C14 | 04 §4.6 "Don't promise that every phone will always ring" | "Must feel like the buzzer" | Both are true. Make an honest claim and back it with the layered fallbacks in section 5 |
| C15 | 03 §3.5: private feedback note, waitlist mode, courier lane, TV board | Not mentioned | Keep them as proposals. The TV board stays in my MVP because it is the fallback for guests who do not scan |

---

## 3. What is straightforward to build

Plain web engineering, with no outside approval needed:

- Tenancy, branches, roles, audit log, staff device pairing.
- Guest page: branding, order status, countdown, wait estimate, full-screen Ready card, review button.
- Real-time status to an open page, with reconnect and a state re-fetch.
- Staff screen (Çağrı mode), TV number board, "not acknowledged" list.
- Snake and the game framework. Four in a Row with a room code.
- Restaurant dashboard, reports, CSV and Excel export, platform admin, feature flags.
- Menu, products, modifiers, the order lifecycle and the kitchen display. This is the *software* half of the POS; the fiscal half is what needs partners.
- Web card loyalty: a server-side ledger shown on a web page.
- Marketing site and legal drafts.
- Web Push on Android (Chrome tab and installed PWA). [F]

## 4. What needs outside accounts, paid services or partners

| Item | Needed for | Cost [F] unless marked | Account requirements |
|---|---|---|---|
| Apple Developer Program | Apple Wallet passes, pass update push | $99 a year (local price varies) | Organisation enrolment needs a company and a D-U-N-S number. Strict reading of the terms: one membership per restaurant brand |
| Google Pay & Wallet Console issuer | Google Wallet passes | No published fee (unverified) | Business profile including a payments profile; Google review before leaving demo mode. **Not available in Türkiye** at research date |
| Google Cloud project + service account | Signing Google Wallet save links | Free tier is enough at this scale (my estimate) | Google account, billing profile |
| ÖKC vendor partnership (Pavo, Beko/Token, Hugin, PAX, Ingenico…) | Legal POS for real venues | Unknown; negotiated | Partner agreement per vendor family; SDK access |
| Licensed e-document integrator (özel entegratör) | e-Adisyon, e-Arşiv where needed | Unknown; usually per document or per month | The *venue* is the e-document user; Hopsira integrates |
| Payment provider (iyzico, PayTR, Param, Sipay…) | Hopsira's own subscription billing; later, online pay-at-table | Usually a percentage per transaction (check each) | Company, tax ID, bank account |
| Hosting, database, Redis, object storage | Everything | Roughly €30–150 a month at pilot scale (my estimate) | Card on file |
| Managed real-time (optional) | Alternative to self-hosting | Ably free to 500 monthly users, Pro $29/mo; Pusher free to 100 connections; Supabase free to 200 connections [F] | I recommend self-hosting instead (section 10) |
| SMS or WhatsApp Business API | Paid alert fallback | Per message; prices not researched yet [Q] | Provider account, Meta business verification for WhatsApp, İYS registration for any promotional use |
| Domain and DNS | Everything public | A few hundred TL a year (my estimate) | Registrar account |
| Error monitoring and uptime | Reliability | Free tiers exist (my estimate) | Account |
| Higgsfield, ElevenLabs, Adobe | Imagery, sounds | Credits; balance to be checked before any paid generation [R] | Connectors are present in this workspace; access to be checked when used |
| Mali müşavir and a lawyer | Fiscal questions, Apple terms, KVKK texts | Professional fees | — |

## 5. Platform limits on iPhone and Android, and the fallback for each

From [research-notifications.md](research/research-notifications.md). [F]

| Behaviour | iPhone, Safari tab | iPhone, Home Screen web app | Android, Chrome tab | Android, installed PWA |
|---|---|---|---|---|
| Ready alert while the phone is locked or the browser closed | **Impossible** | Web Push: install + tap + permission | Web Push: permission | Web Push: permission |
| Custom sound or vibration on a push | Impossible | Impossible | Impossible | Impossible |
| In-page sound when Ready | One tap first + open tab | One tap + open tab | One tap + open tab | Open tab |
| Sound while backgrounded or locked | Impossible | Impossible | Unreliable (page freezes after ~1 min) | Unreliable |
| Vibration | **Never on iPhone** | Never | Tap + open tab | Tap + open tab |
| Keep the screen on (Wake Lock) | Open tab, iOS 16.4+ | Open tab, iOS 18.4+ | Open tab | Open tab |
| Live socket updates | Open tab only | Open tab only | Open tab only | Open tab only |
| Silent switch on | Web audio muted unless `audioSession.type="playback"` (iOS 17+, experimental) | Same | n/a | n/a |

What each behaviour needs:

- **Nothing:** see the order status on a page that is open.
- **A tap:** sound (the "Bildirimleri aç / Sesi aç" button unlocks audio), Android vibration.
- **A permission:** Web Push on Android.
- **An installed PWA plus a permission:** Web Push on iPhone.
- **An open tab with the screen on:** everything on iPhone without an install.

Layered fallbacks [P], in the order they fire:

1. **Open page** (default, no install): one tap on "Sesi aç" unlocks audio and starts Wake Lock. Ready plays the sound, vibrates on Android, and takes over the screen with the full-screen card.
2. **Web Push**: offered on Android straight away, and on iPhone as "Ana ekrana ekle" for regulars. Uses Declarative Web Push on iOS 18.4+ so a broken service worker cannot lose the alert.
3. **Wallet pass update**: a `changeMessage` notification when a pass changes. Apple docs don't confirm it shows on the Lock Screen or makes a sound (unverified), and Apple says never to use it for marketing. I would **not** use it for the Ready alert; Ready is not a pass change, and abusing it risks the certificate.
4. **SMS or WhatsApp** (paid add-on, opt-in, phone number deleted when the order closes).
5. **Staff side**: a "not acknowledged after 60 s" list on the staff screen and KDS, plus the **TV number board** for guests who never scanned.
6. **Fail visibly**: if the page loses its connection, it says so in large type and tells the guest to watch the board.

The guest page will show a short, honest line on iPhone: *"Bu sayfayı açık bırak, ekran kapanmasın. Sıran gelince çalacak."*

## 6. What needs hardware

| Hardware | Needed for | Day one? [P] |
|---|---|---|
| Any phone, tablet or till computer with a browser | Çağrı staff screen | Yes (the venue already has one) |
| A screen or TV with a browser (or a cheap stick) | TV number board | Optional, recommended |
| Android tablet, 10" or larger | POS cashier screen and KDS | Only for Kasa venues |
| YN ÖKC (Android EFT-POS ÖKC) | Legal receipts and card payments | The venue already has one by law. Kasa must integrate with it; we do not supply it |
| 80 mm ESC/POS thermal printer, network | Kitchen tickets, order tickets with the per-order QR | Optional; about 2,000–4,100 TL [F, secondary] |
| Cash drawer | Cash payments | Driven by the ÖKC or printer; only with Kasa |
| 2D barcode scanner or tablet camera | Scanning wallet cards at the till | Tablet camera is enough at first |
| Customer-facing display | Showing the per-order QR to the guest | Optional; the staff phone or tablet can turn round instead |

Hardware is a reason to keep Çağrı (no hardware) as the entry product.

## 7. Legal and fiscal findings for the POS in Türkiye

Summary of [research-turkiye-pos.md](research/research-turkiye-pos.md). These are findings, not legal advice. Every point marked [Q] goes to a mali müşavir.

- **ÖKC is mandatory for restaurants and cafés taxed on the regular regime.** Card payments in the venue run on the ÖKC terminal; GİB had banks withdraw standalone EFT-POS and SoftPOS devices from such businesses in 2024–25. [F] So **Hopsira should not take card-present payments itself.**
- **Order and sales software must be connected to the ÖKC** (VUK 483), and suppliers of unconnected software can be fined (VUK mük. 355/12). [F, partly secondary]
- **Integration route:** GİB's GMP-3 protocol, or vendor SDKs on Android ÖKCs. Access is through partner agreements. [F, secondary]
- **2026 changes:** VUK 593 lets approved YN ÖKCs issue e-documents themselves. VUK 598 (in force 1 January 2027) abolishes the "bilgi fişi" and lets ÖKCs issue e-Arşiv invoices. The ÖKC receipt itself stays. [F]
- **e-Adisyon** is mandatory only for venues GİB notifies; others may join voluntarily. It runs through a licensed integrator and each e-Adisyon links to the ÖKC receipt or e-Arşiv invoice. [F, secondary] Hopsira should integrate with an integrator, not seek its own licence. [P]
- **e-Fatura threshold** is 3M TL gross sales; from 2026 invoices are e-Arşiv (deferred to 2027 for small taxpayers, secondary). [F]
- **Payments law 6493:** Hopsira can integrate a licensed provider's hosted checkout for *online* payments without its own licence, as long as money settles straight to the venue's merchant account. [F] PCI scope stays minimal if card data never touches Hopsira. [F]
- **KVKK:** the venue is the data controller; Hopsira is its processor and needs a data processing agreement with each venue. VERBİS registration is not required below 50 employees and 100M TL balance sheet. [F]
- **İYS:** any commercial SMS or e-mail needs İYS registration and consent records. Ready alerts are transactional; loyalty promotions are commercial. [F]

Three ways to run the POS:

| Option | What it is | Verdict [P] |
|---|---|---|
| (a) Pair by hand | Hopsira takes the order; staff key the total into the ÖKC | Pilot only, and only if a müşavir approves it. The fine risk falls on Hopsira as supplier |
| (b) Integrated with the ÖKC | Hopsira sends each order to the ÖKC via the vendor SDK; the ÖKC prints the fiscal receipt and takes the card | **Recommended** for Kasa. Start with one or two vendor families |
| (c) Hopsira as fiscal system of record | Become an ÖKC manufacturer or licensed integrator | Not realistic for a startup |

**The key question for the standalone product [Q]:** Çağrı handles only order *numbers* and *statuses*, no items or prices. My reading is that this is not "order or sales software" in the VUK 483 sense, so it can sit beside any till today. That reading must be confirmed by a müşavir before launch, and the confirmation should be written down.

## 8. Architectural risks

| Risk | Why it matters | Mitigation [P] |
|---|---|---|
| Missed Ready alert | The product's core promise | Layered fallbacks (section 5), per-order delivery telemetry split by platform, staff "not acknowledged" list, real-device test matrix before every release |
| iOS WebSocket hangs after backgrounding (reported on iOS 26.3) [F] | Silent failure | SSE plus a full state re-fetch on `visibilitychange`; heartbeat every 15 s; show "bağlantı koptu" visibly |
| Fiscal integration depends on vendor partnerships | Kasa cannot ship without it | Keep Kasa behind Çağrı; start partner talks now; design an `FiscalDevice` adapter so each vendor is a module |
| Offline till | Lost sales when the internet drops | POS as an offline-capable PWA: IndexedDB queue, device-allocated order-number ranges, idempotency keys, ordered replay; the ÖKC itself keeps working offline |
| Order numbers repeat across branches and days | Wrong order shown | Key every order by (branch, business day, number); business day cut-off configurable per branch |
| Tenant leaks | One venue seeing another's data | Tenant ID on every row, Postgres row-level security as a second wall, tests that try cross-tenant reads |
| Apple pass terms | Certificate revocation | Decide the branding model before building (question B4) |
| No Google Wallet in Türkiye | Most Android guests cannot use a wallet card | Web card first; Google Wallet behind a feature flag for when it arrives or for foreign guests |
| Double stamps, lost stamps | Trust in loyalty | Ledger with a unique constraint on (order, card); stamps only on Completed; reversal entries, never deletes |
| Scope versus team size | Shipping nothing | Phase plan in section 12; each phase is sellable alone |
| Strangers in Four in a Row | Abuse, safety | No chat, no names, preset emoji only, room codes first |

## 9. Guest journey and order lifecycle

### 9.1 Guest journey

```mermaid
stateDiagram-v2
    [*] --> Landing: scans venue QR
    [*] --> Tracking: scans per-order QR (no typing)
    Landing --> EnterNumber
    EnterNumber --> EnterNumber: wrong / expired / collected number (clear message, rate-limited)
    EnterNumber --> Tracking: number valid for this branch and business day
    Tracking --> Tracking: status update (Waiting → Preparing → Almost ready)
    Tracking --> Playing: opens a game
    Playing --> ReadyCard: order Ready (alert takes over the screen)
    Tracking --> ReadyCard: order Ready
    ReadyCard --> OnMyWay: guest taps "Geliyorum"
    ReadyCard --> Completed: staff mark Completed
    OnMyWay --> Completed: staff mark Completed
    Completed --> ThankYou
    ThankYou --> Review: taps Google review (same button for everyone)
    ThankYou --> LoyaltyOffer: offered a card (web card, Apple Wallet)
    Tracking --> Cancelled: staff cancel
    Cancelled --> [*]
    ThankYou --> [*]
```

### 9.2 Order lifecycle (Çağrı and Kasa share it)

```mermaid
stateDiagram-v2
    [*] --> Waiting: order created (cashier, Çağrı screen, or POS API)
    Waiting --> Preparing: kitchen starts (or automatically)
    Preparing --> AlmostReady: optional per restaurant
    Preparing --> Ready: staff mark Ready → alert fires
    AlmostReady --> Ready
    Ready --> Completed: handed over → stamp awarded if a card is linked
    Waiting --> Cancelled
    Preparing --> Cancelled
    Ready --> Cancelled
    Completed --> Refunded: refund by permission → stamp reversed
    Completed --> [*]
    Cancelled --> [*]
    Refunded --> [*]
```

Rules: only staff move an order. [R] A guest action ("Geliyorum") is recorded as an event and changes no status. Each transition is one database transaction with an idempotency key.

### 9.3 Order-number security (brief 4.1)

| Method | What a stranger can do | Effort for the guest | Verdict [P] |
|---|---|---|---|
| Typed number, scoped to branch and day, rate-limited | Guess a live number and see its status, ETA and Ready. Nothing else | Lowest | Keep as the fallback, with a **reduced view**: status only, no items, no prices, no loyalty, no "Geliyorum" |
| Number + 2-character check code printed beside it | Must guess about 1 in 1,000 per number; rate limit (5 tries per minute per device) makes it impractical | One more field | Use where the venue prints our ticket or shows our screen |
| Signed per-order QR (HMAC token, expires at end of day) | Nothing without the token | Scan only; no typing | **Default** wherever there is a Hopsira screen, ticket or customer display |

A guessed number gives the stranger nothing they could not learn by watching the TV board. Several sessions may follow one order; that is harmless. Loyalty claims, "Geliyorum", and anything personal are allowed only from a verified session (QR or check code).

## 10. How a loyalty card connects to a POS order

```mermaid
sequenceDiagram
    participant G as Guest phone
    participant C as Cashier (Kasa or Çağrı)
    participant H as Hopsira API
    participant W as Apple Wallet / web card
    G->>H: First visit: "Kart al" (no name, no phone)
    H-->>G: Card ID (opaque token) + web card + Add to Apple Wallet
    Note over G,C: Next visit
    G->>C: Shows card QR at the till
    C->>H: Scan → link card to order (order_id, card token)
    C->>H: Order Completed
    H->>H: Ledger: +1 stamp, unique (order_id, card_id)
    H->>W: Push update (APNs empty push → pass re-fetch)
    W-->>G: Card shows new stamp count
```

Ways to link, compared [P]:

1. **Cashier scans the card** (QR with an opaque token plus a short code the cashier can type). Primary method. Works with the tablet camera.
2. **Per-order claim**: the guest's verified session (per-order QR) taps "Damgamı ekle" and the stamp goes to the card remembered on that device. Good for Çağrı venues with no scanner. Claim allowed once per order.
3. **Device-remembered web card** only identifies the card; it never awards a stamp by itself, because scanning the public venue QR does not prove a purchase. [R]

Rules: stamps only on Completed, one per order; Cancel and Refund write a reversal entry; redemption is a ledger entry; manual corrections need the Manager role and a reason, and land in the audit log. [R]

## 11. Recommended architecture and stack

**Shape:** one modular monolith, one Postgres database, one repository. [P] Modules: tenancy, auth, menu, orders, guest-sessions, realtime, notifications, loyalty, wallet, games, reports, billing, admin, fiscal-adapters.

| Layer | Recommendation [P] | Trade-off |
|---|---|---|
| Language | TypeScript end to end | One language for a small team |
| Web apps | SvelteKit for all surfaces (guest, staff, KDS, POS, dashboard, admin, marketing) | Small bundles for cheap Android phones; one framework. Alternative: Next.js (bigger ecosystem, heavier guest page) |
| API | Node.js with Fastify, Zod validation at every boundary | Fast, typed, simple |
| Database | PostgreSQL 16 with Drizzle migrations; row-level security per tenant | Relational fits orders and ledgers |
| Cache, rate limits, pub/sub | Redis | Fans out real-time events across instances |
| Real time | **SSE** for guest order status (state re-fetch on resume, `Last-Event-ID`); **WebSocket** for staff screens, KDS and Four in a Row; both self-hosted on the API | No per-connection fees; SSE is the most robust for one-way status on mobile. Managed services (Ably etc.) are a fallback if we outgrow it |
| Push | Web Push with VAPID; Declarative Web Push payloads for iOS 18.4+ | Free |
| Wallet | `.pkpass` signing in the API; Apple pass web service; Google Wallet module behind a flag | — |
| Auth | Owners and managers: e-mail + password with optional TOTP, or e-mail magic link. Staff: personal 4–6 digit PIN on a paired device. Super admin: mandatory TOTP | PINs are fast at the till; pairing ties them to a known device |
| Offline POS | Installable PWA, IndexedDB outbox, idempotency keys | — |
| Storage | S3-compatible object storage for logos and product images | — |
| Hosting | Managed containers + managed Postgres in an EU region near Türkiye (Frankfurt), or a Türkiye region [Q, KVKK transfer] | — |
| Monitoring | Structured JSON logs, Sentry-style error tracking, uptime checks, per-alert delivery metrics | — |
| Tests | Vitest (unit), Playwright (end to end, phone viewports), real-device checklist for alerts | — |

## 12. Recommended MVP, what to postpone, and where Hopsira wins

### 12.1 Phase order [P]

| Phase | Ships | Sellable as |
|---|---|---|
| 0 | Landing page in Turkish with a live "make your phone ring" demo and a demo request form; müşavir and Apple questions sent | Lead capture, now |
| 1 | Foundation: tenancy, branches, roles, auth, audit, pairing | — |
| 2 | **Hopsira Çağrı**: guest page, per-order QR and typed numbers, real-time status, Ready alert with all layers except SMS, staff screen, TV board, review button, basic owner numbers | **First paid product.** No hardware, no fiscal exposure (subject to the müşavir) |
| 3 | Snake and the game framework | Upgrade to the waiting experience; cheap to build |
| 4 | Loyalty: ledger, web card, Apple Wallet (branding model per B4), cashier scan and per-order claim | Upsell to Çağrı venues; works without a POS |
| 5 | **Kasa**: menu, cashier, KDS, offline, **ÖKC integration with one vendor family** | Opens only once integration is certified with a partner |
| 6 | Four in a Row, reports, multi-branch, platform admin depth | — |
| 7 | Retention: wallet location relevance, guest analytics, SMS/WhatsApp add-on | — |
| 8 | Full marketing site, self-serve onboarding, billing | — |

Changes from the brief's order, with reasons: loyalty moves before the POS because it works on Çağrı and sells to venues that keep their till; the POS waits on a vendor partner it cannot ship without; Snake moves early because it is small and makes demos memorable; a landing page ships in phase 0, as the brief invited.

### 12.2 Postpone

Google Wallet (not in Türkiye), Four in a Row matchmaking with strangers, SMS/WhatsApp, card payments of any kind inside Hopsira, e-Adisyon, waitlist mode, courier lane, Arabic/Russian/German.

### 12.3 What sets Hopsira apart

- **An honest iPhone story** instead of Dorak's silence about locked phones, backed by a TV board and staff fallback.
- **One-scan order linking** (per-order QR) instead of typed receipt numbers.
- **Loyalty earned at pickup**, a card that works with or without a wallet, no sign-up.
- **The wait as a product**: games, real queue position, the venue's own offers.
- **Turkish first**: lira pricing, Turkish support, ÖKC-integrated POS, KVKK-clean by design.
- **Two doors in**: free standalone today, full POS later, same guest experience.

## 13. Product decisions I would push back on

1. **Shipping the own POS before ÖKC integration.** It would expose Hopsira to supplier fines and venues to audit risk. Kasa waits for a partner.
2. **The POS as the headline.** Turkish venues already have a POS and a mandatory ÖKC; switching is a big ask. The buzzer replacement is the wedge; the POS is the upgrade.
3. **Four in a Row with strangers.** At one branch, in a 5-minute wait, a match is unlikely and stranger contact is a risk. Ship it as "play with the person at your table" (room code shown on both phones), with a computer opponent when alone. Same-branch matchmaking only later, and only if data shows demand. No chat ever.
4. **Location reminders as a feature to sell.** Apple only surfaces the pass; Google Wallet is not in Türkiye. Set the location fields because they are cheap, but never sell it as "we remind your guests".
5. **Restaurant-branded Apple passes under one Hopsira certificate.** Conflicts with Apple's terms; needs a decision (B4).
6. **Order limits per day on a POS.** A till must never stop at a plan limit.
7. **Treating the typed order number as identity.** It is a lookup key, not proof of anything.
8. **A "phone always rings" promise on the website.** Say what is true: it rings with the page open; Android rings in the background with notifications on; the TV board catches the rest.

## 14. Reference product: what to take from Dorak

From [research-dorakjo.md](research/research-dorakjo.md), structure only, no wording or assets:

- Show the product moving in the first seconds; a pager-versus-phone comparison; a gallery of branded wait and ready screens; zero-risk offer stacked near the CTA; WhatsApp as the main CTA; owner metrics on the page.
- Gaps to beat: no iPhone answer beyond "keep it open"; typed receipt numbers by default; no named POS integrations; loyalty not marketed at all; Arabic-only marketing site; manual payment.
- Worth noting: Dorak's guest page already speaks Turkish, and its code shows an unadvertised native iPhone app for alerts, which contradicts its "no app" message.

## 15. Questions that block the plan

These follow as a separate set of short questions, each with my recommended answer first, and are recorded in `docs/STATUS.md` once answered.
