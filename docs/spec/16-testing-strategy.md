# 16 · Testing strategy

Automated tests at every level, plus real-device checks for the one thing automation cannot prove: that a real phone rings. [R §6]

## 1. Layers

| Layer | Tool | Scope | Runs |
|---|---|---|---|
| Unit | Vitest | Domain services, state machine, ETA, numbering, check codes, token signing, ledger maths, game reducers | Every commit |
| Property | fast-check | Order transitions never reach an invalid state; ledger balance equals the sum of entries; game reducers never break invariants | Every commit |
| Integration | Vitest + Testcontainers (Postgres, Redis) on D: | API routes with a real DB: RLS, idempotency, outbox, rate limits, SSE replay | Every commit |
| Contract | Zod schemas in `packages/contracts` | Client and server agree on every payload | Every commit |
| End to end | Playwright (Chromium, WebKit) with phone viewports | Full flows across guest, staff, KDS, dashboard, admin | Every pull request |
| Accessibility | axe-core in Playwright + manual screen-reader pass per release | All surfaces | Every pull request / release |
| Visual | Playwright screenshots, LTR and RTL | Key screens in all 5 languages | Every pull request |
| Performance | Lighthouse CI, bundle size checks, Playwright traces with CPU ×4 and Slow 4G | Guest page, website, games | Every pull request |
| Load | k6 | 2,000 concurrent SSE connections, 50 Ready events per second, lookup flood against rate limits | Before each phase launch |
| Real devices | Manual matrix | Alerts, Wake Lock, push, Apple passes | Before every release touching guest or wallet |
| Fiscal | Vendor test ÖKC | Kasa totals = ÖKC receipts; refunds and voids | Before every Kasa release |

## 2. Must-have test cases

### 2.1 Orders and guest

- Every allowed transition succeeds; every other returns `INVALID_TRANSITION`.
- Two devices mark Ready at the same moment: one wins, the other gets `SEQ_CONFLICT`, only one event and one push.
- Same idempotency key twice → same response, one event.
- Number reuse: a number cannot be issued while another order with it is still open (waiting to ready) in the same business day; it can be reused once that order is completed or cancelled, and freely on the next business day. A typed lookup always resolves to the open order, or else the most recent one.
- Business day cut-off at 05:00 Europe/Istanbul: an order at 04:59 belongs to the previous day.
- Lookups: wrong number and wrong check code produce the identical response; 6th attempt in a minute → 429.
- Number-only session cannot ack or claim a stamp (403).
- SSE: drop the connection, change status twice, reconnect with `Last-Event-ID` → both events replayed in order.
- Page hidden then visible: state re-fetch shows Ready even if the SSE event was missed.
- Ready takeover appears above a running game and pauses it.

### 2.2 Tenancy and permissions

- For every endpoint: a token from restaurant A with ids from restaurant B → 404, and nothing written.
- RLS on: a raw query without `app.restaurant_id` returns zero rows.
- Every cell of the permission matrix (`12` §3) has a test.

### 2.3 Loyalty

- One order can never earn twice: concurrent completes, retries, guest claim + cashier scan race.
- Cancel and refund after an earn produce exactly one reversal.
- Redemption needs a sufficient balance; balance never computed from cached values that disagree with the ledger (check job).
- Manual correction without a reason → 422; with a reason → audit entry.
- Apple web service: wrong `ApplePass` token → 401; registration idempotent; "list updated" honours the tag; pass bytes validate (manifest hashes, signature chain incl. WWDR).

### 2.4 Kasa

- Server recomputes prices; a tampered client total is ignored.
- Offline 30 minutes: 50 orders and status changes replay in order with no duplicates; number blocks never collide across two devices.
- ÖKC failure codes (cancelled, offline, paper out, declined) leave the order in a recoverable draft.
- Refund flow reverses the stamp and writes the audit entry.

### 2.5 Games

- Four in a Row win detection (horizontal, vertical, both diagonals), draw on a full board, illegal moves rejected server-side.
- Disconnect for 30 s ends the game; reconnect within 30 s resumes.
- Order Ready mid-game: both players paused; room ends after 60 s with `order_ready`.

### 2.6 Security

- Rate limits for every public endpoint (`12` §5).
- CSRF rejected without a token; CORS rejects foreign origins.
- File upload: SVG with script rejected; oversize rejected; EXIF stripped.
- Order token: tampered signature, expired, wrong branch → rejected; old key accepted for 48 h after rotation.
- No personal data in logs: a log scanner test fails the build on phone or e-mail patterns.

## 3. Real-device alert matrix

As in `10-notification-capabilities.md` §6. Minimum devices: a current iPhone, an iPhone on iOS 16.4–17, a low-end Android (Android 10–12, 3 GB RAM), a recent Android. Results recorded in `docs/testing/alerts-{date}.md`. A release that fails any row on the guest page does not ship. [P]

## 4. Test data and environments

- Seed script creates the demo restaurant "Hopsira Demo Kafe" with two branches, a menu, staff with known test PINs written to the seed file (not to chat), and a loyalty programme. [R safety rules on test credentials]
- Staging mirrors production settings with Apple sandbox certificates where possible; Apple pass push works only in production APNs, so pass updates are verified with Hopsira's own production pass type on a test card. [F]
- No production data in staging.

## 5. CI pipeline

1. Install (pnpm store on D:), type-check, lint.
2. Unit + property tests.
3. Integration tests with containers.
4. Build; bundle size check (guest JS ≤ 80 KB gzipped).
5. Playwright e2e + axe + visual (LTR/RTL).
6. Lighthouse CI on guest page and website.
7. Dependency vulnerability scan.

A red step blocks merging. Load tests and device matrix run before phase launches and releases.
