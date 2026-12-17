# 14 · Development roadmap

One phase at a time: build, test, show proof, commit, report what is not done. [R §11.9] Durations are working estimates for one full-time developer working with Claude Code; they are proposals, not promises. [P]

## 1. Phase overview

```mermaid
flowchart LR
    P0[0 Landing + live demo] --> P1[1 Foundation]
    P1 --> P2[2 Hopsira Çağrı]
    P2 --> P3[3 Four in a Row + game framework, then Snake]
    P2 --> P4[4 Loyalty: web card + Apple Wallet]
    P2 --> P5[5 Kasa: POS + KDS + ÖKC]
    P3 --> P6[6 More games, reports, multi-branch, admin depth]
    P4 --> P6
    P5 --> P6
    P6 --> P7[7 Retention + SMS/WhatsApp]
    P7 --> P8[8 Full site, self-serve, billing]
    V[ÖKC vendor partnership<br/>founders, starts now] -.gates.-> P5
    M[Müşavir opinion Q1–Q2<br/>founders, starts now] -.gates sale of.-> P2
    M -.gates.-> P5
```

Changes from the brief's order (discovery report §12): loyalty before POS; games early, with Four in a Row first (D13); a landing page in phase 0. [P, founders chose "landing page, then Çağrı" (D7)]

## 2. Phases

### Phase 0 · Landing page with a live demo (1–2 weeks)

| | |
|---|---|
| Ships | Turkish landing page (EN, AR, RU, DE behind it), "make your phone ring" demo (minimal real-time demo branch), demo request form with KVKK notice, WhatsApp CTA, KVKK/privacy/cookie drafts marked for a lawyer |
| Accept when | Lighthouse mobile ≥ 90 performance and ≥ 95 accessibility on a throttled run; demo rings a real Android and a real iPhone with the page open; form stores a lead with consent version |
| Needs from founders | Domain choice and purchase (D14); yes to rent the VPS and backup storage (D9) before going public; WhatsApp number; company details for the footer |
| Not in it | Sign-up, dashboards. Prices may be shown (D6) |

### Phase 1 · Foundation (2–3 weeks)

| | |
|---|---|
| Ships | Monorepo, CI, Docker Compose on D:, Postgres + RLS, Redis, auth (owner e-mail/password/TOTP, staff PIN, device pairing, admin TOTP), restaurants, branches, memberships, roles, audit log, feature flags, i18n skeleton (5 languages), design tokens and base components |
| Accept when | Tenant-isolation test suite passes; permission matrix tests pass; a manager can pair a device and a cashier can sign in with a PIN |

### Phase 2 · Hopsira Çağrı (4–6 weeks)

| | |
|---|---|
| Ships | Order lifecycle, numbering, check codes, per-order QR tokens, guest page (all screens in `08`), SSE with resume, unlock tap, Wake Lock, takeover, Web Push (Android, iPhone Home Screen), staff screen, not-acknowledged list, TV board, review button, owner basics (branding, review link, prep time, poster/table card PDFs, today's numbers), platform admin basics, soft plan limits |
| Accept when | Real-device matrix (`10` §6) passes; p95 Ready → shown < 2 s on 4G; rate limits verified; Playwright suite covers G-1…G-16 and S-1…S-8 |
| Gate before selling | Müşavir opinion on Q1 in writing |
| Pilot | 5 venues, free, founders on site for one rush each (from `docs/04`) |

### Phase 3 · Games: Four in a Row first (3–4 weeks)

Game shell, order bar, pause on Ready, sound sprite, WebSocket rooms. **Four in a Row** (D13): play the computer, play a friend at the same branch by room code, rematch, disconnect and Ready-mid-game handling. Then Snake. Accept: two real phones finish a game over 4G; Ready on either phone pauses both; 60 fps on a throttled mid-range Android; takeover always wins.

### Phase 4 · Loyalty (3–4 weeks)

| | |
|---|---|
| Ships | Programmes, cards, ledger, cashier scan (camera), short-code entry, guest claim, redemption, corrections with audit, web card, Apple Wallet: signer, venue wizard, pass template, web service, APNs updates, location relevance |
| Accept when | Ledger property tests (no double earn, reversals exact); a stamp reaches an Apple pass on a real iPhone within 30 s; wizard tested end to end with Hopsira's own Apple account |
| Needs from founders | Hopsira's own Apple Developer membership (organisation, D-U-N-S); lawyer's Service Provider terms (Q3) before the first venue connects |

### Phase 5 · Hopsira Kasa (6–10 weeks, gated)

| | |
|---|---|
| Ships | Menu management, cashier screen, KDS, offline queue and number blocks, ÖKC adapter for the first vendor, refunds, discounts, kitchen printing, Kasa reports |
| Gate | Signed partnership and SDK from one ÖKC vendor (Q6) and the müşavir's confirmation (Q2). Without both, Kasa runs only on the demo branch |
| Accept when | 200 orders through a real ÖKC test device with zero mismatches between Kasa totals and ÖKC receipts; offline test (30 min without internet) loses nothing |

### Phase 6 · Depth (4–6 weeks)

Tic-tac-toe and memory (proposed), same-branch matchmaking behind a flag, full reports and exports, multi-branch views, admin: usage, support tickets, impersonation, alert health dashboard.

### Phase 7 · Retention (3–4 weeks)

Guest analytics (aggregate only), Google Wallet if available in Türkiye, SMS/WhatsApp add-on (provider chosen and priced first), private feedback note, white-label options.

### Phase 8 · Full marketing site and self-serve (3–4 weeks)

All sections in W-2, pricing with final lira numbers, self-serve onboarding wizard, subscription billing through a Turkish payment provider for **Hopsira's own fees** (venues paying Hopsira; this is not guest payments, D3), e-Arşiv invoicing of Hopsira's fees through an integrator.

## 3. Founder hand-offs and when they are needed

Each will be given in the brief's six-step format (where, what, how, result, check, back to Claude) at the time it is needed. [R §10]

| Hand-off | Needed by | Cost |
|---|---|---|
| Ask a mali müşavir Q1 (Çağrı outside VUK 483?) and the questions in `research/research-turkiye-pos.md` §9 | Before Phase 2 sales | Professional fee |
| Domain purchase (hopsira.com / hopsira.com.tr, after trademark check) | Phase 0 public launch | Yearly fee |
| Türkiye VPS and off-site backup storage (D9) | Phase 0 public launch | Within €500/month (D8) |
| Error tracking and uptime accounts | Phase 0 | Free tiers |
| VAPID keys (generated by Claude into the secret store, no account needed) | Phase 2 | Free |
| Apple Developer Program for Hopsira (organisation, D-U-N-S) | Phase 4 | $99/year |
| Lawyer: Apple Service Provider terms, KVKK texts, DPA | Phase 4 (texts: Phase 0) | Professional fee |
| ÖKC vendor partner talks | Start now; gates Phase 5 | Negotiated |
| ElevenLabs Ready-sound concepts (quote first) | Phase 2 | Credits |
| Higgsfield marketing visuals (quote first) | Phase 0 / 8 | Credits |
| SMS/WhatsApp provider | Phase 7 | Per message |
| Payment provider for Hopsira's own subscriptions, e-document integrator | Phase 8 | Per transaction / per document |
| Test devices: one low-end Android, one iPhone | Phase 0 | One-off |

## 4. Definition of done (every phase)

1. Code merged on `main` with tests passing in CI.
2. Proof shown to the founders: screenshots or a short screen recording, and real-device results where alerts are involved.
3. `docs/STATUS.md` updated (done, in progress, waiting on founders, blocked, next).
4. A list of what is not done and why.
5. No unbuilt feature shown as working anywhere. [R §11.5]

## 5. Documents to update after approval

The older documents stay untouched until the founders approve this plan; then: `README.md` (scope and status), `docs/03-product-plan.md` (superseded sections marked), `docs/02-business-model.md` (pointer to `spec/02`), `docs/06-open-decisions.md` (D1–D11 recorded, #11 closed), `docs/07-build-prompt.md` (marked superseded), `brand/kit/brand-guidelines.html` (one-word logo rule). [R §2]
