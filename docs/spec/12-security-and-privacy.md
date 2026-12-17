# 12 · Security and privacy

Security is never traded for speed. [R §11] Law in the launch market: KVKK (6698), İYS for commercial messages, the fiscal rules in `07`. Research: `research/research-turkiye-pos.md` §6–7.

## 1. Authentication

| Who | Method | Session | Tag |
|---|---|---|---|
| Owner, manager | E-mail + password (argon2id, min 10 chars, breached-password check against a local k-anonymity list [P]); optional TOTP; e-mail verification; reset by one-time link (15 min) | HttpOnly Secure SameSite=Lax cookie, 12 h idle / 30 days absolute; re-auth for sensitive actions | R D10 |
| Cashier, kitchen | Personal 4–6 digit PIN, **only on a paired device** of their branch | PIN session 12 h or until "Çıkış"; auto-lock after 10 min idle on POS [P] | R D10 |
| Device | Paired with a 6-character code (10 min, single use) created by a manager; receives a random 256-bit device secret stored hashed | Revocable from the dashboard instantly | R |
| Hopsira admin | E-mail + password + **mandatory TOTP**; separate admin origin; IP allowlist optional | 8 h | R D10 |
| Guest | No account. Opaque session token from the order QR or number lookup | Ends at the business day cut-off; 30-day deletion | R |
| Card holder | Opaque card token in the browser | Until the card is removed | R |

PIN brute force: 5 wrong PINs on a device → 1-minute lock; 15 in an hour → device locks and the manager is notified. [P]

## 2. Authorisation

Checks happen in the domain service layer, not in route handlers alone. Each request carries `{ actor, restaurantId, branchIds[], role, deviceId? }`. [P]

## 3. Permission matrix

✓ allowed · B = own branches only · — not allowed

| Action | Super admin | Owner | Manager | Cashier | Kitchen |
|---|---|---|---|---|---|
| Create restaurant, change plan, suspend | ✓ | — | — | — | — |
| Feature flags | ✓ | — | — | — | — |
| View any restaurant (impersonation, audited) | ✓ | — | — | — | — |
| Restaurant settings, billing info | read | ✓ | — | — | — |
| Create / archive branches | ✓ | ✓ | — | — | — |
| Branch settings, branding, review link | ✓ | ✓ | B | — | — |
| Invite / remove owners | ✓ | ✓ | — | — | — |
| Invite / remove managers, cashiers, kitchen; set PINs | — | ✓ | B (not owners/managers) | — | — |
| Pair / revoke devices | — | ✓ | B | — | — |
| Menu, taxes, discounts | — | ✓ | B (branch overrides) | — | — |
| Create order | — | ✓ | B | B | — |
| Advance to preparing / almost ready / ready | — | ✓ | B | B | B |
| Complete order | — | ✓ | B | B | — [P] |
| Cancel unpaid order | — | ✓ | B | B | — |
| Cancel paid order, refund | — | ✓ | B | — | — |
| Apply discount within cashier limit | — | ✓ | B | B | — |
| Apply discount above limit | — | ✓ | B | — (manager PIN) | — |
| Link card, redeem reward | — | ✓ | B | B | — |
| Manual stamp correction | — | ✓ | B | — | — |
| Loyalty programme rules | — | ✓ | — | — | — |
| Apple Wallet connection | — | ✓ | — | — | — |
| Reports | — | ✓ | B | — | — |
| Export reports | — | ✓ | B | — | — |
| Audit log | ✓ | ✓ | B (read) | — | — |

## 4. Tenant isolation

- Every tenant table has `restaurant_id`; every query is scoped by the domain layer.
- Postgres row-level security with `FORCE ROW LEVEL SECURITY` as a second wall (`05-database-design.md` §5).
- Object storage keys prefixed by restaurant id; signed URLs expire in 10 minutes.
- Redis keys and channels namespaced by restaurant and branch.
- Automated test suite tries every endpoint with a second tenant's ids and must get 404. [R N-4]

## 5. Public guest endpoints: rate limits and abuse

| Endpoint | Limit (sliding window, Redis) | On breach |
|---|---|---|
| Number lookup (`POST /public/guest-sessions` by number) | 5 / minute per (branch, client key); 30 / minute per IP; 600 / minute per branch | 429 + `Retry-After`; per-branch breach alerts Hopsira |
| Order token session start | 30 / minute per IP | 429 |
| SSE connect | 20 / minute per session | 429 |
| Card create | 3 / hour per client key; 100 / hour per branch | 429 |
| Card claim | 5 / minute per card | 429 |
| Leads, demo orders | 5 / hour per IP | 429 |
| Short-code lookup at the till | 30 / minute per device | Lock + manager notice |

Client key = a random id stored in the browser (not a fingerprint). IPs are used in memory for rate limiting and never stored; logs keep a salted, daily-rotated hash only. [P]

Wrong number and wrong check code return the same error so a guesser learns nothing. [R §4.1]

## 6. Guest session security

What a stranger who guesses a live number can see and do:

| Session type | Can see | Can do |
|---|---|---|
| Number only (where the venue allows it) | Number, status, ETA, Ready, pickup point, venue branding | Nothing: no "Geliyorum", no stamp claim, no items, no prices |
| Number + check code / order QR | The same, plus | "Geliyorum", stamp claim |

The number-only view shows nothing the TV board does not already show to the room, so a guess is harmless. Several sessions may follow one order. [R]

Order QR tokens are HMAC-signed, expire at the business day cut-off, and carry no personal data (`06` §8).

## 7. Personal data inventory and retention (KVKK)

Roles: the **venue is the data controller** for its guests and staff; **Hopsira is the processor**, under a data processing agreement (DPA) every venue accepts at sign-up. For its own leads and venue account holders, Hopsira is controller. [F pos §6]

| Data | Personal? | Purpose | Legal basis [P, lawyer to confirm] | Retention |
|---|---|---|---|---|
| Guest session, order number, timestamps, UA family | Pseudonymous at most | Run the alert | Contract performance / legitimate interest | 30 days |
| Push subscription endpoint | Pseudonymous | Deliver the alert | Explicit permission in the browser | With the session |
| Loyalty card token, stamps | Pseudonymous | Loyalty | Contract (programme terms shown at creation) | Until 60 days without a visit (founder decision, 18 December 2026) |
| Apple pass device registration (device library id, push token) | Pseudonymous | Pass updates | Contract | Until unregistered |
| Phone number for SMS/WhatsApp (phase 7) | **Yes** | One alert | Explicit consent | Deleted when the order closes |
| Staff name, e-mail, PIN hash | Yes | Accounts | Contract | Account life + 1 year |
| Audit log (actor ids) | Yes | Security, accountability | Legal obligation / legitimate interest | 2 years |
| Leads (name, phone, e-mail) | Yes | Sales follow-up | Explicit consent | 12 months unless customer |
| Kasa orders and fiscal references | Business records | Management reports | Legal obligation | Per müşavir (Q2) |

No special-category data. No precise location stored (wallet location relevance uses branch coordinates only). VERBİS: Hopsira is likely below the threshold (< 50 staff, < 100M TL balance sheet) unless that changes; confirm with the lawyer. [F]

Data subject requests: a venue can find a card by short code and delete it; guests can delete their web card on the device and request deletion through the venue. [P]

Cross-border transfer: servers are in Türkiye (D9), so the main database needs no KVKK md. 9 transfer formalities. Foreign services that touch personal data (Apple and Google push and wallet, e-mail, error tracking) still need the lawyer to confirm the transfer route (standard contract notified to the Authority) before production. [Q4]

## 8. İYS and messages

- Ready alerts, pass updates and order messages are **transactional**: no İYS consent needed. [F]
- Any promotional message (campaigns to card holders) is commercial: requires prior consent recorded in İYS under the venue's brand code. Not in scope until phase 7; the design keeps transactional and promotional channels separate. [F, R]
- Apple `changeMessage` is never used for marketing (Apple forbids it). [F]

## 9. Payments

Hopsira processes no payments (D3). No card data is ever received or stored. Fiscal results from the ÖKC are filtered on the tablet to receipt identifiers before upload. PCI DSS scope: none for Hopsira. [R, F]

## 10. Wallet pass security

See `09-loyalty-wallet-integration.md` §7. Summary: venue signing keys encrypted with a key-encryption key held only by the signer on a private network; per-pass auth tokens hashed; no personal data in barcodes.

## 11. Audit log

Append-only table, no UPDATE or DELETE grants for the application role. [R]

Logged: sign-ins and failures, PIN lockouts, device pair/revoke, role and membership changes, branch and branding changes, review-link changes, menu price changes, discounts above cashier limit, cancellations of paid orders, refunds, stamp corrections, redemptions, programme rule changes, Apple Wallet connection steps, plan changes, suspensions, impersonation start/end and every action during it, data exports, deletions.

Each entry: actor, role, restaurant, branch, entity, before, after, reason (required where noted), request id, time.

## 12. API protection

- Zod validation on every input; unknown fields rejected.
- CSRF token on cookie-authenticated writes; `SameSite=Lax`.
- CORS: only Hopsira origins.
- Security headers: strict CSP (no inline scripts, nonce-based), HSTS, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` allowing only camera (staff/POS) and none on guest except `screen-wake-lock`.
- File uploads (logos, product images): type sniffing, size limits (2 MB), re-encoded to WebP server-side, EXIF stripped.
- Dependencies: lockfile, automated vulnerability scanning in CI, monthly update window.
- Secrets in the host's secret store; rotation runbook for `ORDER_TOKEN_SECRET`, VAPID, `WALLET_KEK`.

## 13. Backup and recovery

| Item | Target [P] |
|---|---|
| Postgres | Point-in-time recovery (7 days) + daily snapshot kept 30 days, encrypted, in a second location in the same legal region |
| Object storage | Versioning on; 30-day retention of deleted objects |
| Redis | Rebuildable; queues persisted; loss of Redis loses only rate-limit counters and live game rooms |
| RPO / RTO | 5 minutes / 1 hour |
| Restore drill | Quarterly, written up in `docs/runbooks/` |

## 14. Threat model summary

| Threat | Main control |
|---|---|
| Guessing order numbers | Branch/day scope, rate limits, reduced view, check codes, order QR |
| Fake "Ready" or status change | Only authenticated staff devices can change status; guests have no write path |
| Cross-tenant data access | Domain scoping + RLS + tests |
| Stolen tablet | Device revocation, PIN, auto-lock, no export from devices |
| Insider at a venue inflating stamps | Ledger + audit + anomaly flags; manager-only corrections with reason |
| Hopsira admin misuse | TOTP, impersonation with reason and expiry, full audit |
| Signing key theft | Signer isolation, KEK, no keys in the API |
| Denial of service on guest endpoints | Rate limits, CDN for static assets, autoscaling on API |
