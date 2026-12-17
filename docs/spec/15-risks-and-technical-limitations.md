# 15 · Risks and technical limitations

## 1. Hard limitations (cannot be engineered away) [F]

| Limitation | Source | What Hopsira does |
|---|---|---|
| A locked iPhone cannot be alerted by a web page in a Safari tab | research-notifications §1 | Wake Lock keeps the screen on; honest copy; push for Home Screen installs; staff list and TV board |
| iPhones never vibrate from the web | research-notifications §3 | Visual flash and sound instead |
| No custom sound or vibration on any web push | research-notifications §1 | Clear title and body; the in-page sound plays when the guest opens the page |
| iPhone silent switch can mute web audio | research-notifications §2 | `audioSession.type = "playback"` where available; on-screen warning |
| Background pages are suspended (iOS) or frozen after ~1 min (Android) | research-notifications §5 | State re-fetch on every return to the page; push for background |
| Focus / Do Not Disturb can hold notifications | research-notifications §1 | Staff fallback |
| Google Wallet not available in Türkiye | research-wallets B6 | Web card; Google Wallet behind a flag |
| Apple location relevance surfaces the pass only; no notification; user can turn it off | research-wallets A4 | Never sold as a reminder |
| Hopsira cannot be the fiscal record; POS must integrate with the ÖKC | research-turkiye-pos §1 | Kasa gated on a vendor integration |
| In-venue card payments must use the ÖKC | research-turkiye-pos §1.5 | Hopsira handles no payments (D3) |

## 2. Risk register

Likelihood and impact: L/M/H. [P]

| # | Risk | L | I | Mitigation | Owner |
|---|---|---|---|---|---|
| R1 | A guest's phone does not ring and the venue loses trust | H | H | Layered alerts, honest copy, delivery metrics with alarms, release device matrix, staff list | Engineering |
| R2 | ÖKC vendors refuse or delay SDK access | M | H | Talk to several vendors in parallel; Çağrı and Sadakat earn revenue without Kasa | Founders |
| R3 | Müşavir says Çağrı also falls under VUK 483 | L–M | H | Ask before selling (Q1). If so, Çağrı's "typed receipt number" mode becomes the only mode and Hopsira stores no item or price data; re-check | Founders |
| R4 | Supplier fine exposure (VUK mük. 355/12) if Kasa is used without integration | M (if rushed) | H | Product refuses fiscal-less operation outside the demo branch and approved pilots | Engineering |
| R5 | Apple rejects or revokes passes under the Service Provider model | L–M | M | Per-venue accounts (D4), lawyer-written terms, ask Apple with the first pilot; web card always works | Founders |
| R6 | Venues find the Apple Developer enrolment too hard (D-U-N-S, $99) | H | M | Web card first; Apple Wallet presented as a Pro upgrade with a guided wizard; Hopsira can help on a call | Founders |
| R7 | Guests don't scan | M | H | Per-order QR on the screen or ticket, cashier script, scan-rate metric with coaching (docs/04) | Founders |
| R8 | Order number guessing | M | L | Rate limits, reduced view, check codes, order QR | Engineering |
| R9 | Stamp fraud by staff or guests | M | M | Ledger, one earn per order, anomaly flags, audit | Engineering |
| R10 | Scope too large for the team | H | H | Each phase sellable alone; strict phase gates; no parallel phases without more people | Founders |
| R11 | Five languages add QA load and translation mistakes | M | M | Turkish source, native review before launch, `needs-review` flag in catalogues, RTL visual tests | Founders + engineering |
| R12 | WebKit regressions (e.g. reported iOS 26.3 WebSocket hang) | M | M | SSE for guests, resume logic, watch WebKit release notes each release | Engineering |
| R13 | Cheap Android phones too slow for games | M | L | Budgets, lazy loading, 60 fps tests with CPU throttling | Engineering |
| R14 | KVKK transfer issues for foreign services (servers are in Türkiye, D9) | L | M | Lawyer confirms the transfer route for push, wallet, e-mail and error tracking before production (Q4) | Founders |
| R15 | Lira devaluation erodes euro-anchored prices | H | M | Quarterly review written into the terms (docs/05) | Founders |
| R16 | A POS or QR-menu competitor copies the feature | M | M | Speed, loyalty and the honest alert story; integration API for partners | Founders |
| R17 | Offline Kasa data conflicts | L | M | Device number blocks, idempotency keys, seq checks, replay tests | Engineering |
| R18 | Hosting provider outage during a lunch rush | L | H | Health checks, status page, staff screen shows "Hopsira'ya ulaşılamıyor: numaraları sesle çağırın" | Engineering |

## 3. Unverified points to watch

From the research files, marked unverified there:

- Exact Lock Screen behaviour and sound of Apple Wallet `changeMessage` notifications.
- Whether Apple accepts a platform signing on behalf of many venues under the Service Provider clause.
- TRY price of the Apple Developer Program.
- Google Wallet issuer cost and Türkiye availability changes.
- Whether one tap unlocks Web Audio on iOS for the rest of the page's life (widely relied on; test on devices).
- Behaviour of Android Web Push under aggressive OEM battery savers.
- 2026/2027 revalued amounts of the VUK mük. 355/12 penalty.
- Which ÖKC models can show a third-party QR on their customer display.
- GİB e-Adisyon notification status of target venues.

Each is re-checked when the phase that depends on it starts.
