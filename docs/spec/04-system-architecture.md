# 04 · System architecture

Stack approved by the founders (D11). Hosting decided (D9): one shared system for all venues, starting on one VPS in Türkiye (§10). Everything below runs in containers, so it can move between providers.

## 1. Shape

One **modular monolith**: one API process type, one worker process type, one web app, one Postgres, one Redis. [R §6] No microservices. The single exception is the **pass signer**, which runs as a separate small process so wallet private keys never sit in the internet-facing API (Apple's own guidance). [P, F wallets A3]

```mermaid
flowchart LR
    subgraph Clients
      G[Guest page<br/>phone browser]
      S[Staff screen / KDS / POS<br/>tablet PWA]
      B[TV board]
      O[Dashboard / Admin]
      W[Marketing site]
      AW[Apple Wallet]
    end
    subgraph Hopsira
      WEB[SvelteKit web<br/>SSR + static]
      API[Fastify API<br/>REST + SSE + WS]
      WRK[Worker<br/>jobs, push, wallet]
      SIGN[Pass signer<br/>private network only]
      PG[(PostgreSQL<br/>RLS)]
      RD[(Redis<br/>pub/sub, rate limits, queues, game rooms)]
      OBJ[(Object storage<br/>logos, images, passes)]
    end
    subgraph Outside
      APNS[Apple APNs]
      WP[Browser push services]
      OKC[Venue ÖKC<br/>via vendor SDK]
    end
    G & S & B & O & W --> WEB
    G & S & B & O --> API
    AW --> API
    API --> PG & RD & OBJ
    WRK --> PG & RD & OBJ
    WRK --> SIGN
    WRK --> APNS & WP
    S <--> OKC
```

The ÖKC is reached from the **tablet**, not from our server: vendor SDKs talk to the device on the local network or on the same Android device. [F pos §1.4, P]

## 2. Modules

Each module owns its tables, its routes and its tests. Modules talk through service interfaces in-process and through domain events on an internal bus (in-memory + Redis for cross-instance). [P]

| Module | Owns | Depends on |
|---|---|---|
| `tenancy` | restaurants, branches, settings, branding, business days | — |
| `identity` | users, memberships, roles, devices, sessions, PINs, TOTP | tenancy |
| `audit` | audit log | — (everyone writes) |
| `billing` | plans, subscriptions, usage counters, feature flags | tenancy |
| `orders` | orders, items, events, numbering, ETA | tenancy, identity |
| `guest` | guest sessions, lookups, acknowledgement, push subscriptions | orders |
| `realtime` | SSE and WebSocket gateways, fan-out | orders, guest, games |
| `notify` | alert deliveries, Web Push sender, (later) SMS/WhatsApp | guest |
| `loyalty` | programmes, cards, stamp ledger, redemptions | orders |
| `wallet` | Apple pass templates, registrations, Apple accounts, push; Google adapter (flagged) | loyalty |
| `menu` | categories, products, modifiers, taxes, discounts (Kasa) | tenancy |
| `fiscal` | ÖKC adapter interface, fiscal receipts, vendor modules | orders |
| `games` | game registry, rooms, matchmaking | realtime |
| `reports` | read models, exports | orders, loyalty |
| `support` | tickets, impersonation grants | identity |
| `marketing` | leads (demo requests), public demo | — |
| `admin` | platform admin views and actions | all (read), billing, tenancy |

## 3. Repository layout

```
apps/
  web/                SvelteKit: guest, staff, kds, pos, board, dashboard, admin, marketing (route groups)
  api/                Fastify server: REST, SSE, WS
  worker/             job runner (BullMQ)
  signer/             pass signing service (private)
packages/
  domain/             module services, pure TypeScript, no framework code
  db/                 Drizzle schema, migrations, RLS policies, seed
  contracts/          Zod schemas shared by web and api (request/response, events)
  realtime-client/    SSE/WS client with reconnect, used by web
  games/              game modules (snake, connect-four, …) + framework
  i18n/               message catalogues tr, en, ar, ru, de
  ui/                 Svelte components and design tokens (from brand/kit/tokens.json)
  fiscal-adapters/    one folder per ÖKC vendor
tests/
  e2e/                Playwright
docs/ brand/ assets/ scripts/   (existing)
```

pnpm workspaces. Node 22 LTS. All caches (`pnpm store`, Playwright browsers) configured to live on D:. [R §6]

## 4. Web app surfaces

One SvelteKit app, separate route groups, separate bundles so the guest page stays small. [P]

| Route group | Path | Rendering | Install |
|---|---|---|---|
| Marketing | `/`, `/{lang}/…` | Static prerender | — |
| Guest | `/v/{branchSlug}`, `/o/{orderToken}` | SSR shell + tiny client | Installable PWA (for iPhone push) |
| Staff (Çağrı) | `/staff` | SPA | PWA, offline shell |
| POS (Kasa) | `/pos` | SPA | PWA, offline data |
| Kitchen | `/kds` | SPA | PWA |
| TV board | `/board` | SPA | — |
| Dashboard | `/app` | SSR | — |
| Admin | `/admin` (separate origin recommended) | SSR | — |

Guest JavaScript budget: under 80 KB gzipped for tracking; games load on demand. [P N-2]

## 5. Real-time design

From `research/research-notifications.md` §5 and the transport section. [F]

### 5.1 Guest status: SSE

- `GET /api/v1/guest/sessions/{id}/stream` (SSE). Events: `order.status`, `order.eta`, `order.cancelled`, `heartbeat` (every 15 s).
- Every event carries a monotonically increasing `seq` per order. The client sends `Last-Event-ID`; the server replays missed events from the order's event table.
- On `visibilitychange` to visible, on `online`, and on `pageshow`, the client **closes and reopens** the stream and fetches `GET /guest/sessions/{id}` for the full state. Never trust a stream that was in the background. (iOS suspends background pages; Chrome freezes after about 1 minute.) [F]
- If no heartbeat for 35 s while visible: reconnect with backoff (1, 2, 4, 8, max 15 s) and show "Bağlantı koptu" after 10 s offline.
- Fallback: if SSE fails 3 times, poll `GET /guest/sessions/{id}` every 5 s while visible.

### 5.2 Staff, KDS, POS, board, games: WebSocket

- `GET /ws` upgrade, authenticated by device session.
- Subscriptions: `branch:{id}:orders`, `branch:{id}:board`, `room:{id}`.
- Same `seq` and resume rules. Staff devices must also re-sync on reconnect with `GET /branches/{id}/orders?active=true`.

### 5.3 Fan-out

API instances subscribe to Redis channels. A status change commits to Postgres first, then publishes `order:{id}` and `branch:{id}` messages (transactional outbox: the event row is written in the same transaction; the worker publishes any event not yet published). [P]

```mermaid
sequenceDiagram
    participant T as Staff tablet
    participant A as API
    participant DB as Postgres
    participant R as Redis
    participant A2 as API (other instance)
    participant P as Guest page
    participant Wk as Worker
    T->>A: PATCH /orders/57 {status: READY, idem-key}
    A->>DB: BEGIN; update order; insert order_event(seq); insert outbox; COMMIT
    A->>R: PUBLISH order:57, branch:3
    A-->>T: 200 order
    R-->>A2: message
    A2-->>P: SSE event (seq 4, READY)
    Wk->>DB: read outbox (unpublished)
    Wk->>Wk: Web Push to subscribed sessions
```

## 6. Background jobs (worker)

BullMQ queues on Redis. [P]

| Queue | Jobs |
|---|---|
| `notify` | Web Push sends, retries, expired subscription cleanup |
| `wallet` | Sign pass, APNs push, Apple registration cleanup |
| `outbox` | Publish unpublished events (safety net) |
| `business-day` | Close and open business days per branch cut-off |
| `retention` | Delete guest sessions after 30 days, purge expired data (see 12 §7) |
| `reports` | Nightly aggregates |
| `email` | Verification, password reset, owner daily summary |

## 7. Internationalisation

- Message catalogues in `packages/i18n` (ICU MessageFormat). Turkish is the source language. [R D5]
- Guest language: `Accept-Language` → saved choice → branch default. Switcher on every guest screen.
- Arabic: `dir="rtl"` on the document, CSS logical properties only (`margin-inline-start`, never `margin-left`), mirrored icons where direction matters, numbers stay Western digits for order numbers.
- Staff, POS, KDS, dashboard: Turkish and English at launch. [P]

## 8. Offline

- Staff and POS are PWAs with a service-worker app shell.
- POS keeps menu, active orders and an outbox in IndexedDB; details in `07-pos-specification.md` §6.
- Guest page has no offline mode beyond the "Bağlantı koptu" screen.

## 9. Configuration and secrets

`.env.example` lists every variable. Secrets come from the host's secret store. Nothing secret in the repo. [R]

| Variable | Use |
|---|---|
| `DATABASE_URL`, `REDIS_URL` | Data stores |
| `APP_ORIGIN`, `GUEST_ORIGIN`, `ADMIN_ORIGIN` | Public URLs (domain decided later, D9) |
| `ORDER_TOKEN_SECRET` | HMAC for per-order QR tokens (rotated with key ID) |
| `SESSION_SECRET` | Cookie signing |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web Push |
| `SIGNER_URL`, `SIGNER_SHARED_KEY` | API/worker → signer |
| `WALLET_KEK` | Key-encryption key for venue pass certificates (signer only) |
| `OBJECT_STORE_*` | Images and generated files |
| `SMTP_*` | E-mail |
| `SENTRY_DSN` | Errors |

## 10. Deployment

### 10.1 Hosting plan (D9, decided 18 December 2026)

One shared, multi-tenant system serves every venue; row-level security keeps each venue's data apart (spec 05). No venue gets its own server; a dedicated setup is only a possible Kurumsal option later. [R D9]

| Stage | Machines | What runs where |
|---|---|---|
| Launch to ~50 venues | 1 VPS (about 4 vCPU, 8 GB RAM, SSD) | Web, API, worker, Postgres, Redis and the signer in Docker Compose, the signer on an internal network only |
| ~50 to ~300 venues | 2–3 VPS | Postgres on its own machine (or managed Postgres); web, API and worker on one or two machines |
| Beyond | More app machines behind a load balancer | Added when the metrics in §11 show the need |

- **Provider:** Türkiye-based VPS, so guest personal data stays in the country and KVKK md. 9 transfer formalities are not needed for the servers themselves (spec 12 §7). Provider not chosen yet. [P]
- **VPS, not a dedicated server:** lower cost, resized in minutes, provider handles hardware faults, snapshots built in. A dedicated server is reconsidered only under steady heavy load. [P]
- **Backups:** nightly encrypted Postgres dump plus WAL archiving to object storage at a **different provider**; a restore is tested monthly. [R]
- **Single-machine risk:** at stage 1 a machine fault stops every venue. Mitigation: provider snapshots, the off-site backup, and a written restore runbook targeting under 2 hours. Stage 2 removes the database from the same failure. [P]
- **Cost:** stage 1 including backups stays well within the €500/month budget (D8). Each rental needs the founders' yes.

### 10.2 Target shape (stage 2 onward)

| Piece | Requirement |
|---|---|
| Containers | API (≥ 2 instances), worker (1–2), web (≥ 2 or static + SSR), signer (1, private network only) |
| Postgres | Managed, PITR backups, daily snapshot, in the chosen region |
| Redis | Managed, persistence on (queues) |
| TLS | Everywhere; HTTP/2 for SSE multiplexing |
| Load balancer | Must support long-lived connections (SSE/WS idle timeout ≥ 60 s) |
| Region | Türkiye (D9) |

Environments: `local` (Docker Compose on D:), `staging`, `production`. Deploys only with the founders' yes. [R §10]

## 11. Observability

- Structured JSON logs with `requestId`, `tenantId`, `branchId`, never personal data.
- Error tracking (Sentry or equivalent).
- Metrics: alert latency (Ready tap → SSE sent → client ack received), push sent/failed, SSE connections, WS connections, job queue depth, DB latency.
- Alert health dashboard in admin (A-5), split by platform from the client's user agent family (not stored per guest).
- Uptime checks on guest page, API health, SSE endpoint.
