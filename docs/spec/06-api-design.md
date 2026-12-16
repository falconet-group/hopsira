# 06 · API design

REST + JSON under `/api/v1`, SSE and WebSocket for real time. Fastify with Zod schemas from `packages/contracts`; every request and response is validated. [R §6]

## 1. Conventions

| Topic | Rule |
|---|---|
| Auth | Web users: HttpOnly, Secure, SameSite=Lax session cookie + CSRF token header on writes. Devices: `Authorization: Device <id>.<secret>` then a short-lived staff PIN session cookie. Guests: `Authorization: Guest <session token>` (opaque, 32 bytes) |
| Tenant | Derived from the session; never trusted from the body. Branch ids in paths are checked against the caller's scope |
| Idempotency | Every POST/PATCH that changes orders, stamps or redemptions requires `Idempotency-Key` (UUID). Same key + same body → same response; same key + different body → 409 |
| Errors | `{ "error": { "code": "ORDER_NOT_FOUND", "message": "…", "details": {} } }`. Codes are stable; messages are for logs, the UI translates codes |
| Pagination | Cursor: `?cursor=…&limit=50` |
| Versioning | `/api/v1`; breaking change → `/api/v2` |
| Times | ISO 8601 UTC |
| Money | Integer kuruş |

## 2. Public guest endpoints

Rate limits in `12-security-and-privacy.md` §5.

### 2.1 Branch landing

`GET /api/v1/public/branches/{branchSlug}`

```json
{
  "branch": { "id": "01J…", "name": "Moda", "restaurantName": "Kahve Durağı",
              "branding": { "logoUrl": "https://…/logo.webp", "primary": "#FF5A20", "waitingText": {"tr": "…"} },
              "typedNumberPolicy": "with_code", "locales": ["tr","en","ar","ru","de"] },
  "features": { "games": ["snake","connect-four"], "loyalty": true, "appleWallet": true }
}
```

### 2.2 Start a guest session

`POST /api/v1/public/guest-sessions`

By per-order QR:

```json
{ "orderToken": "v1.k3.AbC…" , "locale": "tr" }
```

By typed number:

```json
{ "branchSlug": "kahve-duragi-moda", "number": 57, "checkCode": "K7", "locale": "tr" }
```

`201`:

```json
{ "sessionId": "01J…", "sessionToken": "gs_…", "verified": true,
  "order": { "number": 57, "status": "preparing", "etaAt": "2026-12-16T09:41:00Z",
             "prepTargetSeconds": 360, "pickupPoint": "Bar", "seq": 3 },
  "view": "full" }
```

Errors: `ORDER_NOT_FOUND` (404), `ORDER_EXPIRED` (410, different business day), `ORDER_COLLECTED` (410), `ORDER_CANCELLED` (410), `RATE_LIMITED` (429 with `Retry-After`), `TYPED_NUMBERS_DISABLED` (403). Wrong check code and unknown number both return `ORDER_NOT_FOUND`, so a guesser cannot tell which part was wrong.

### 2.3 Session state and stream

- `GET /api/v1/guest/sessions/{id}` → full state (same `order` object).
- `GET /api/v1/guest/sessions/{id}/stream` → SSE:

```
id: 4
event: order.status
data: {"status":"ready","readyAt":"2026-12-16T09:40:12Z","pickupPoint":"Bar","seq":4}

event: heartbeat
data: {}
```

### 2.4 Guest actions

| Endpoint | Body | Allowed when |
|---|---|---|
| `POST /guest/sessions/{id}/audio-unlocked` | `{ "uaFamily": "ios_safari" }` | Any session (telemetry for alert reliability) |
| `POST /guest/sessions/{id}/alert-shown` | `{ "seq": 4 }` | Any session; marks `client_shown_at` |
| `POST /guest/sessions/{id}/ack` | `{}` | Verified session, order Ready |
| `PUT /guest/sessions/{id}/push-subscription` | Web Push `PushSubscription` JSON | Any session |
| `POST /guest/sessions/{id}/review-click` | `{}` | Order Completed (counts taps; no other effect) |

### 2.5 Loyalty from the guest page

| Endpoint | Body | Result |
|---|---|---|
| `POST /public/loyalty/cards` | `{ "branchSlug": "…" , "guestSessionId": "…" }` | Creates a card. Returns `cardToken` (stored in the browser), `shortCode`, `appleWalletUrl` if available. If the session is verified and the order Completed, also claims this order's stamp |
| `GET /public/loyalty/cards/me` | `Authorization: Card <cardToken>` | Card state for the web card |
| `POST /public/loyalty/cards/me/claim` | `{ "guestSessionId": "…" }` | Links the session's order to the card. Needs a verified session, Completed order, no existing link. Idempotent by order |
| `GET /public/loyalty/cards/me/apple-pass` | `Authorization: Card …` | `application/vnd.apple.pkpass` |

### 2.6 Public demo and leads

- `POST /public/demo/orders` → creates a sandbox order on the Hopsira demo branch, returns a per-order QR and a "press Ready" token. Rate-limited per IP. [R W-3]
- `POST /public/leads` → `{ name, venueName, phone?, email?, city, message?, consentTextVersion }`. Captcha-free; honeypot field + rate limit. Consent is required.

## 3. Staff, POS and KDS endpoints

Device-authenticated; most actions also need a staff PIN session.

| Method and path | Purpose | Role |
|---|---|---|
| `POST /devices/pair` | `{ code }` → device id + secret | — (code is the auth) |
| `POST /staff/sessions` | `{ membershipId, pin }` → PIN session on this device | cashier, kitchen, manager, owner |
| `GET /branches/{b}/orders?active=true` | Active orders for the screen | cashier, kitchen |
| `POST /branches/{b}/orders` | Create order (Çağrı or Kasa) | cashier |
| `PATCH /orders/{o}/status` | Status change | cashier, kitchen (not to completed for kitchen [P]) |
| `POST /orders/{o}/card-link` | `{ cardToken? , shortCode? }` | cashier |
| `POST /orders/{o}/refund` | Kasa; with reason | manager |
| `POST /loyalty/cards/{c}/redeem` | `{ orderId? }` | cashier |
| `POST /orders/{o}/fiscal-result` | Kasa: tablet reports the ÖKC result | cashier (device) |
| `POST /devices/{d}/number-blocks` | Kasa offline number range | device |
| `GET /orders/{o}/ticket` | ESC/POS bytes or a printable HTML ticket with the per-order QR | cashier |

### 3.1 Create an order (Çağrı)

```http
POST /api/v1/branches/01J…/orders
Idempotency-Key: 6b1c…
Content-Type: application/json

{ "source": "cagri", "number": null, "prepTargetSeconds": 360 }
```

```json
201
{ "id": "01J…", "number": 57, "checkCode": "K7", "status": "waiting",
  "etaAt": "2026-12-16T09:41:00Z",
  "orderUrl": "https://{GUEST_ORIGIN}/o/v1.k3.AbC…",
  "seq": 1 }
```

### 3.2 Create an order (Kasa)

```json
{ "source": "kasa", "clientOrderId": "dev7-000312",
  "items": [ { "productId": "01J…", "quantity": 2,
               "modifiers": [ { "optionId": "01J…" } ], "note": "az şekerli" } ],
  "discountIds": [], "prepTargetSeconds": null }
```

The server recomputes every price from the menu; client totals are never trusted. Response includes `totalKurus` and the ÖKC payload to send (see 07 §5).

### 3.3 Change status

```http
PATCH /api/v1/orders/01J…/status
Idempotency-Key: 0f3e…

{ "to": "ready", "expectedSeq": 3 }
```

`200` with the new order. `409 SEQ_CONFLICT` if someone else changed it first (the client re-syncs). `422 INVALID_TRANSITION` for transitions not in `07-pos-specification.md` §2.

## 4. Dashboard endpoints (owner, manager)

Grouped by resource; all CRUD with standard verbs.

`/restaurants/{r}` · `/restaurants/{r}/branches` · `/branches/{b}/settings` · `/restaurants/{r}/members` · `/branches/{b}/devices` · `/branches/{b}/pairing-codes` · `/restaurants/{r}/loyalty/program` · `/restaurants/{r}/loyalty/cards?shortCode=` · `/loyalty/cards/{c}/adjust` (manager; reason required) · `/restaurants/{r}/menu/*` · `/restaurants/{r}/apple-wallet` (wizard steps: `POST csr`, `PUT certificate`, `POST test-pass`) · `/branches/{b}/qr-assets` (poster and table card PDFs) · `/restaurants/{r}/reports/{report}?from=&to=&branch=&format=json|csv|xlsx`.

## 5. Apple Wallet web service

Implemented exactly as Apple specifies; served from `{APP_ORIGIN}/wallet/apple`. [F wallets A3]

| Apple endpoint | Hopsira behaviour |
|---|---|
| `POST /v1/devices/{deviceLibraryIdentifier}/registrations/{passTypeIdentifier}/{serialNumber}` | Check `Authorization: ApplePass <token>` against the card's `apple_auth_token_hash`; upsert registration with the push token; 201 or 200 |
| `GET /v1/devices/{deviceLibraryIdentifier}/registrations/{passTypeIdentifier}?passesUpdatedSince=` | Serial numbers updated since the tag; 204 if none |
| `GET /v1/passes/{passTypeIdentifier}/{serialNumber}` | Fresh signed `.pkpass`; honours `If-Modified-Since` |
| `DELETE /v1/devices/…/{serialNumber}` | Remove registration |
| `POST /v1/log` | Log at warn level, rate-limited |

## 6. Admin endpoints

Separate origin, `/admin/api/v1`, platform admin session with TOTP. Restaurants, subscriptions, suspension, feature overrides, support tickets, impersonation grants, alert health. Every write is audited with a reason.

## 7. WebSocket protocol

Messages are JSON `{ "t": "type", … }`.

| Direction | Type | Payload |
|---|---|---|
| client → server | `sub` | `{ "ch": "branch:01J…:orders", "since": 120 }` |
| server → client | `ev` | `{ "ch": "…", "seq": 121, "type": "order.status", "data": { … } }` |
| server → client | `resync` | Gap too large; client must re-fetch |
| both | `ping`/`pong` | Every 20 s |
| client → server | `game` | Game moves, see `11-gaming-system.md` §4 |

## 8. Per-order QR token format

`v1.{keyId}.{base64url(payload)}.{base64url(hmac)}`

- payload: `{ o: orderId, b: branchId, d: businessDayDate, e: expiresAtEpoch }`
- HMAC-SHA256 with `ORDER_TOKEN_SECRET[keyId]`; key rotation keeps the previous key valid for 48 h.
- Expires at the branch's business-day cut-off. A token works only while the order is not Completed, Cancelled or Refunded, except that it opens the thank-you screen for 2 hours after completion.
- The token carries no personal data. [R]
