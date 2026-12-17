# 05 · Database design

PostgreSQL 16, Drizzle ORM and migrations in `packages/db`. [R D11]

## 1. Conventions

- Primary keys: UUID v7 (time-ordered). [P]
- Every tenant-owned table has `restaurant_id uuid not null`; branch-owned tables also `branch_id`.
- Timestamps `timestamptz`, stored in UTC; each branch has a `timezone` (default `Europe/Istanbul`).
- Money: `bigint` kuruş (1 TL = 100), currency fixed to TRY. No floats.
- Enums as Postgres enums for statuses, text with check constraints for everything that may grow.
- Soft delete only where history matters (`archived_at`); ledgers and events are append-only.
- Every migration is forward-only and reviewed; destructive changes in two steps.

## 2. Entity relationships

```mermaid
erDiagram
    RESTAURANT ||--o{ BRANCH : has
    RESTAURANT ||--o{ MEMBERSHIP : has
    USER ||--o{ MEMBERSHIP : holds
    MEMBERSHIP }o--o{ BRANCH : "scoped to (membership_branch)"
    BRANCH ||--o{ DEVICE : pairs
    RESTAURANT ||--|| SUBSCRIPTION : has
    PLAN ||--o{ SUBSCRIPTION : priced_by
    BRANCH ||--o{ BUSINESS_DAY : opens
    BUSINESS_DAY ||--o{ ORDER : contains
    ORDER ||--o{ ORDER_ITEM : has
    ORDER_ITEM ||--o{ ORDER_ITEM_MODIFIER : has
    ORDER ||--o{ ORDER_EVENT : logs
    ORDER ||--o{ GUEST_SESSION : followed_by
    GUEST_SESSION ||--o| PUSH_SUBSCRIPTION : may_have
    ORDER ||--o{ ALERT_DELIVERY : produces
    ORDER ||--o| FISCAL_RECEIPT : "fiscalised by (Kasa)"
    RESTAURANT ||--o{ LOYALTY_PROGRAM : runs
    LOYALTY_PROGRAM ||--o{ LOYALTY_CARD : issues
    LOYALTY_CARD ||--o{ STAMP_ENTRY : ledger
    ORDER ||--o{ STAMP_ENTRY : "earns / reverses"
    ORDER ||--o| ORDER_CARD_LINK : linked_card
    LOYALTY_CARD ||--o{ ORDER_CARD_LINK : linked_orders
    RESTAURANT ||--o| APPLE_WALLET_ACCOUNT : connects
    LOYALTY_CARD ||--o{ APPLE_PASS_REGISTRATION : registered_on
    RESTAURANT ||--o{ MENU_CATEGORY : has
    MENU_CATEGORY ||--o{ PRODUCT : has
    PRODUCT }o--o{ MODIFIER_GROUP : uses
    MODIFIER_GROUP ||--o{ MODIFIER_OPTION : has
    BRANCH ||--o{ GAME_ROOM : hosts
    RESTAURANT ||--o{ AUDIT_LOG : records
```

## 3. Tables

Only the columns that matter for the design are listed; every table also has `created_at`, and mutable ones `updated_at`.

### 3.1 Tenancy and identity

| Table | Key columns | Constraints and notes |
|---|---|---|
| `restaurant` | id, legal_name, display_name, slug, status (`active`,`suspended`,`closed`), default_locale, branding jsonb (logo_key, colours, waiting_text) | slug unique |
| `branch` | id, restaurant_id, name, slug, timezone, address, lat, lng, business_day_cutoff (time, default 05:00), google_review_url, pickup_point_text jsonb (per locale), default_prep_seconds, almost_ready_enabled, typed_number_policy (`off`,`with_code`,`number_only`), settings jsonb | unique (restaurant_id, slug); review URL validated as `https://` Google domain (`g.page`, `search.google.com`, `maps.app.goo.gl`) |
| `user` | id, email (nullable, citext), password_hash (argon2id), totp_secret_enc, display_name, locale, is_platform_admin | email unique where not null |
| `membership` | id, user_id, restaurant_id, role (`owner`,`manager`,`cashier`,`kitchen`), pin_hash (argon2id, nullable), status | unique (user_id, restaurant_id) |
| `membership_branch` | membership_id, branch_id | empty set for owner = all branches |
| `device` | id, restaurant_id, branch_id, kind (`staff`,`pos`,`kds`,`board`), name, paired_at, last_seen_at, revoked_at, secret_hash | device secret stored hashed; one row per paired device |
| `pairing_code` | code_hash, branch_id, kind, expires_at (10 min), used_at | single use |
| `auth_session` | id, user_id nullable, device_id nullable, kind (`web`,`device`,`staff_pin`), expires_at, ip_hash, user_agent_family | staff_pin sessions are bound to a device |
| `audit_log` | id, restaurant_id nullable, actor_type, actor_id, action, entity, entity_id, before jsonb, after jsonb, reason, request_id, at | append-only (no UPDATE/DELETE grants) |

### 3.2 Billing and flags

| Table | Key columns | Notes |
|---|---|---|
| `plan` | code (`free`,`basic`,`pro`,`enterprise`,`kasa`), limits jsonb, features jsonb | seeded |
| `subscription` | restaurant_id, plan_code, kasa_branches int, status, period_start, period_end, price_kurus, billing_note | manual invoicing at first |
| `usage_daily` | branch_id, day, orders_counted, over_limit bool | for soft limits |
| `feature_flag` | key, default_on, description | |
| `feature_override` | flag_key, restaurant_id nullable, branch_id nullable, on bool | most specific wins |

### 3.3 Orders

| Table | Key columns | Constraints and notes |
|---|---|---|
| `business_day` | id, branch_id, local_date, opened_at, closed_at | unique (branch_id, local_date) |
| `order` | id, restaurant_id, branch_id, business_day_id, number int, check_code char(2), source (`cagri`,`kasa`,`api`), status enum, prep_target_seconds, eta_at, ready_at, completed_at, cancelled_at, refunded_at, created_by_device_id, created_by_user_id, client_order_id (offline id), total_kurus nullable, paid_state (`unknown`,`paid`,`unpaid`) | unique (business_day_id, number) **where status in (waiting, preparing, almost_ready, ready)**; unique (branch_id, client_order_id); check_code from alphabet `23456789ABCDEFGHJKLMNPQRSTUVWXYZ` |
| `order_item` | id, order_id, product_id, name_snapshot, unit_price_kurus, quantity, tax_rate_bp, note | Kasa only |
| `order_item_modifier` | id, order_item_id, option_id, name_snapshot, price_kurus | |
| `order_event` | order_id, seq int, type, from_status, to_status, actor_type, actor_id, at, idempotency_key, published_at | PK (order_id, seq); unique (order_id, idempotency_key) |
| `order_number_block` | id, branch_id, business_day_id, device_id, start, end | offline POS number ranges, see 07 §6 |
| `fiscal_receipt` | id, order_id, vendor, device_serial, status (`pending`,`printed`,`failed`,`voided`), receipt_no, z_no, raw_result jsonb (no card data) | one active per order |

Order status enum: `waiting`, `preparing`, `almost_ready`, `ready`, `completed`, `cancelled`, `refunded`. Transitions are enforced in the domain service and re-checked by a trigger. [R G-7]

### 3.4 Guest

| Table | Key columns | Notes |
|---|---|---|
| `guest_session` | id, order_id, branch_id, token_hash, verified bool, method (`order_qr`,`number_code`,`number_only`), locale, ua_family (`ios_safari`,`ios_pwa`,`android_chrome`,`android_pwa`,`other`), audio_unlocked_at, acknowledged_at, last_seen_at | no IP, no fingerprint stored; deleted after 30 days |
| `push_subscription` | id, guest_session_id, endpoint, p256dh, auth, created_at, failed_at | deleted with the session or on 404/410 |
| `alert_delivery` | id, order_id, guest_session_id, channel (`sse`,`ws`,`web_push`,`sms`,`whatsapp`), sent_at, client_shown_at, ack_at, error | drives the "not acknowledged" list and reliability metrics |
| `lookup_attempt` | key_hash, branch_id, window_start, count | or Redis only; see 12 §5 |

### 3.5 Loyalty and wallet

| Table | Key columns | Constraints and notes |
|---|---|---|
| `loyalty_program` | id, restaurant_id, name, stamps_required int (2–30), reward_text jsonb, qualifying_rule jsonb (`any_completed` or `min_total_kurus`), active, starts_at | one active per restaurant (partial unique) |
| `loyalty_card` | id, restaurant_id, program_id, token_hash, short_code char(6), status (`active`,`blocked`), apple_serial uuid, apple_auth_token_hash, last_used_at | short_code unique per restaurant; **no personal data** |
| `stamp_entry` | id, restaurant_id, card_id, order_id nullable, kind (`earn`,`reverse`,`redeem`,`adjust`), delta int, reason, actor_type, actor_id, idempotency_key, at | **unique (order_id) where kind = 'earn'** (one stamp per order, across all cards); unique (order_id) where kind = 'reverse'; unique (idempotency_key) |
| `order_card_link` | order_id PK, card_id, method (`cashier_scan`,`guest_claim`,`short_code`), linked_by, at | one card per order |
| `card_balance` (view) | card_id, stamps = sum(delta where kind in earn,reverse,adjust) − redeemed×required, rewards_available | materialised per card on write for speed |
| `apple_wallet_account` | restaurant_id PK, team_id, pass_type_id, cert_fingerprint, cert_expires_at, cert_blob_enc (encrypted, signer-only), status (`pending_csr`,`active`,`expired`,`revoked`), service_provider_agreement_at | private key never leaves the signer |
| `apple_pass_registration` | device_library_id, pass_type_id, serial, push_token, registered_at | PK (device_library_id, pass_type_id, serial) |
| `pass_update` | card_id, updated_at | feeds "list updated passes" |

### 3.6 Menu (Kasa)

`menu_category` (restaurant_id, name jsonb, sort, archived_at) · `product` (restaurant_id, category_id, name jsonb, description jsonb, image_key, price_kurus, tax_rate_bp, prep_seconds, station, active) · `branch_product` (branch_id, product_id, price_override_kurus, available) · `modifier_group` (restaurant_id, name jsonb, min_select, max_select) · `modifier_option` (group_id, name jsonb, price_kurus) · `product_modifier_group` (product_id, group_id, sort) · `tax_rate` (restaurant_id, name, rate_bp) · `discount` (restaurant_id, name, kind `percent`|`amount`, value, requires_role).

### 3.7 Games, support, marketing

| Table | Key columns | Notes |
|---|---|---|
| `game_room` | id, branch_id, game_key, code (4 digits), status, created_at, ended_at, result jsonb | live state in Redis; row for metrics only; deleted after 30 days |
| `support_ticket` | id, restaurant_id, opened_by, subject, status, messages jsonb | |
| `impersonation_grant` | id, admin_user_id, restaurant_id, reason, read_only, expires_at, approved_by | |
| `lead` | id, name, venue_name, phone, email, city, message, consent_at, consent_text_version, source | personal data with consent; retention 12 months unless converted [P] |

## 4. Order numbering

- Çağrı: `number` is either issued (next free number in the business day, 1–999, wraps to 1 skipping numbers still active) or typed by staff to match the till receipt.
- Kasa: numbers come from the device's `order_number_block` when offline, from the server when online.
- `check_code`: 2 random characters from a 32-character alphabet (1,024 combinations), generated per order. [P]
- A number is unique among **open** orders (waiting to ready) of the same business day and branch. Re-using a typed number that is still open is refused with "Bu numara açık".

## 5. Tenant isolation in the database

Application code always filters by `restaurant_id`. Postgres row-level security is the second wall. [R N-4]

```sql
alter table "order" enable row level security;
alter table "order" force row level security;

create policy tenant_isolation on "order"
  using (restaurant_id = current_setting('app.restaurant_id')::uuid);

-- Each request runs inside a transaction that first sets:
--   select set_config('app.restaurant_id', $1, true);
-- Platform admin queries use a separate role with BYPASSRLS and are audited.
```

Public guest endpoints resolve the branch from the slug or order token **before** setting `app.restaurant_id`, using a narrow `SECURITY DEFINER` function that returns only the ids.

## 6. Loyalty ledger rules in SQL

```sql
-- One earned stamp per order, ever.
create unique index stamp_one_earn_per_order
  on stamp_entry (order_id) where kind = 'earn';

-- A reversal needs an earlier earn for the same order (checked in the service),
-- and can happen once.
create unique index stamp_one_reverse_per_order
  on stamp_entry (order_id) where kind = 'reverse';
```

Award flow (one transaction): lock the order row → check status = completed and a card link exists and the rule qualifies → insert `stamp_entry(kind='earn', delta=1, idempotency_key='earn:'||order_id)` with `on conflict do nothing` → update card balance → insert outbox event `loyalty.stamp_earned` → commit. The wallet push happens after commit from the outbox. [R L-3]

## 7. Retention

| Data | Kept | Then |
|---|---|---|
| `guest_session`, `push_subscription`, `alert_delivery` | 30 days | Deleted; aggregates stay |
| `game_room` | 30 days | Deleted |
| `order` and items (Çağrı) | 2 years [P, Q2] | Deleted; daily aggregates stay |
| `order`, items, `fiscal_receipt` (Kasa) | As the müşavir advises (VUK record periods) [Q2] | — |
| `stamp_entry`, `loyalty_card` | While the card is active; 60 days without a visit → card and entries deleted (founder decision, 18 December 2026) | — |
| `audit_log` | 2 years [P] | Deleted |
| `lead` | 12 months unless converted | Deleted |

## 8. Indexes worth stating

- `order (branch_id, business_day_id, status)` for the staff screen.
- `order (business_day_id, number)` for guest lookup.
- `order_event (published_at) where published_at is null` for the outbox.
- `guest_session (order_id)`; `alert_delivery (order_id, ack_at)`.
- `stamp_entry (card_id, at)`.
