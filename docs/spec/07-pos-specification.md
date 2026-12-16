# 07 · POS specification (Hopsira Kasa) and the shared order lifecycle

Founder decisions: integrate with the venue's ÖKC (D1); Hopsira takes no payments (D3); Kasa ships to a venue only when its ÖKC model is supported (K-6). Research: `research/research-turkiye-pos.md`.

**Positioning:** Kasa is "sipariş + mutfak + sadakat, ÖKC entegre". It is never sold as a cash-register replacement. [F pos §8, P]

## 1. What the law means for the design

| Fact [F] | Design consequence |
|---|---|
| Restaurants and cafés must use a YN ÖKC; the ÖKC fiş or an e-Arşiv invoice is the legal sale document | Kasa never prints a "receipt". The ÖKC does |
| Order and sales software must work connected to the ÖKC (VUK 483 md. 8); suppliers of unconnected software can be fined (VUK mük. 355/12) | No "manual keying" mode in the product. Kasa refuses to take orders in a branch without a working ÖKC link, except in the offline queue described in §6 |
| Card-present payments must run on the ÖKC terminal; SoftPOS and standalone EFT-POS were withdrawn | Payment always happens on the ÖKC. Kasa sends the basket and waits for the result |
| From 1 January 2027 the "fatura bilgi fişi" is gone; invoices on request become e-Arşiv from the ÖKC | Kasa's "Fatura iste" flow sends buyer details to the ÖKC for an e-Arşiv invoice |
| Hopsira's own printers may print only non-fiscal slips | Kitchen tickets and order tickets carry a non-fiscal footer; exact wording to be confirmed (Q2) |

## 2. Order lifecycle (shared by Çağrı and Kasa)

```mermaid
stateDiagram-v2
    [*] --> waiting: created
    waiting --> preparing: kitchen starts / auto on payment (Kasa)
    waiting --> ready: Çağrı one-tap
    preparing --> almost_ready: optional per branch
    preparing --> ready
    almost_ready --> ready
    ready --> completed: handed over
    waiting --> cancelled
    preparing --> cancelled
    almost_ready --> cancelled
    ready --> cancelled
    completed --> refunded: manager, Kasa only
    completed --> [*]
    cancelled --> [*]
    refunded --> [*]
```

| From → to | Who | Side effects |
|---|---|---|
| (new) → waiting | cashier, API | Number, check code, per-order token, ETA |
| waiting → preparing | kitchen, auto | ETA recalculated |
| preparing → almost_ready | kitchen | Guest soft chime |
| any open → ready | cashier, kitchen | **Ready alert** to all guest sessions; push; board update; 60-s acknowledgement timer |
| ready → completed | cashier | Stamp if a card is linked and the rule qualifies; thank-you screen |
| open → cancelled | cashier (manager if a fiscal receipt exists) | Guest sees cancelled; if paid on the ÖKC, the ÖKC void/return is required first |
| completed → refunded | manager | ÖKC return flow; stamp reversed; audit entry with reason |
| ready → preparing | kitchen, within 2 min | Undo a mistaken Ready; guest sees "Hazırlanıyor" again with an apology line [P] |

Every transition: one DB transaction, `order_event` with `seq`, idempotency key, outbox event. [R §6]

## 3. Cashier screen

Built for a queue: large targets (≥ 56 px), no modal chains, every action reachable in two taps. [R §5]

Layout (landscape tablet, 10" or larger):

```
┌───────────────┬─────────────────────────────┬───────────────────┐
│ Categories    │ Products grid (photo, name, │ Current order     │
│ (left rail)   │ price)                      │ items, modifiers, │
│               │                             │ discounts, total  │
│               │                             │ [Kart okut]       │
│               │                             │ [ÖKC'ye gönder]   │
├───────────────┴─────────────────────────────┴───────────────────┤
│ Active orders strip: 57 Hazırlanıyor · 58 Hazır · 59 Bekliyor…   │
└──────────────────────────────────────────────────────────────────┘
```

Flow:

1. Tap products; modifiers open as an inline sheet (required groups first); quantity stepper; per-item note.
2. Discounts: only those the signed-in role may apply; manager PIN prompt for others.
3. "Kart okut": camera opens; scanning a card QR or typing its 6-character code links the card and shows its stamps and any reward available. "Ödülü kullan" redeems it on this order (records a `redeem` ledger entry; the reward item is added at 0 TL with the programme's reward text).
4. "ÖKC'ye gönder": Kasa sends the basket to the ÖKC (§5). The order shows "Ödeme bekleniyor" until the result arrives.
5. Result OK → order number shown big with the per-order QR (turn the tablet or use the ÖKC's customer display if the vendor SDK allows showing a QR [Q6]). Order goes to the kitchen.
6. Result failed / cancelled on the ÖKC → order stays a draft; cashier can retry or discard.

Active orders view: tiles with number, age, status, items count, guest-following marker, not-acknowledged marker. Tap a tile for actions: Ready, Completed, Cancel, Reprint kitchen ticket, Link card.

## 4. Kitchen display (KDS)

**Recommendation:** a separate paired device in `kds` mode, from the same app. Very small venues may switch the cashier tablet to a split "Kasa + Mutfak" layout. [P, brief asked for a view]

- Read from 2 m with wet hands: order number ≥ 64 px, item lines ≥ 28 px, dark background option, high contrast. [R §5]
- Columns: Bekliyor · Hazırlanıyor · Hazır. Tap a ticket to advance it ("bump"). Long-press for undo within 2 minutes.
- Elapsed time per ticket against the target; amber at 80 % of target, red at 100 %, flashing border at 150 %. [P]
- Station filter (bar, kitchen) from `product.station`; an order is Ready when every station has bumped it, or when the expeditor bumps it. [P]
- Sound on new ticket (configurable). No sound on Ready (the guest's phone rings, not the kitchen).
- Keyboard and bump-bar support (keys 1–9 select, Enter bumps). [P]

## 5. ÖKC integration

### 5.1 Adapter interface

Every vendor family is one module in `packages/fiscal-adapters/{vendor}` implementing:

```ts
interface FiscalDevice {
  vendor: 'pavo' | 'beko' | 'hugin' | 'pax' | 'ingenico' | string;
  connect(config: DeviceConfig): Promise<DeviceStatus>;
  sendSale(sale: FiscalSale): Promise<FiscalResult>;      // payment happens on the device
  requestInvoice(sale: FiscalSale, buyer: BuyerInfo): Promise<FiscalResult>; // e-Arşiv via ÖKC (2027)
  voidSale(ref: FiscalRef, reason: string): Promise<FiscalResult>;
  refundSale(ref: FiscalRef, lines: FiscalLine[]): Promise<FiscalResult>;
  status(): Promise<DeviceStatus>;
}

type FiscalSale = {
  clientOrderId: string;
  lines: { name: string; quantity: number; unitPriceKurus: number; vatRateBp: number; }[];
  discounts: { name: string; amountKurus: number }[];
  totalKurus: number;
};

type FiscalResult =
  | { ok: true; receiptNo: string; zNo: string; paidWith: 'card' | 'cash' | 'mixed' | 'other'; raw: unknown }
  | { ok: false; code: 'CANCELLED_ON_DEVICE' | 'DEVICE_OFFLINE' | 'PAPER_OUT' | 'DECLINED' | 'UNKNOWN'; raw: unknown };
```

The adapter runs **on the tablet** (Android app-to-app intent, local IP, or a vendor SDK wrapped in a small Android shell if the vendor requires native code [Q6]). Results are posted to `POST /orders/{o}/fiscal-result`. Card numbers and card data never reach Hopsira: the `raw` field is filtered to receipt identifiers before upload. [R §7]

### 5.2 Sequence

```mermaid
sequenceDiagram
    participant C as Cashier tablet (Kasa)
    participant A as Hopsira API
    participant D as ÖKC (vendor SDK)
    participant K as KDS
    C->>A: POST order (items) — server prices it
    A-->>C: order draft + FiscalSale payload
    C->>D: sendSale(payload)
    D->>D: guest pays by card or cash on the ÖKC
    D-->>C: receiptNo, zNo, paidWith
    C->>A: POST fiscal-result (idem-key)
    A-->>K: WS order.new
    A-->>C: order waiting + per-order QR
```

### 5.3 Vendor plan

1. Founders open partner talks with two vendor families common in target venues (Q6). Candidates from research: Pavo, Beko/Token, Hugin, PAX, Ingenico. [F]
2. Hopsira builds the adapter against the vendor's SDK and test device.
3. Müşavir confirms the integration meets VUK 483 md. 8 (Q2).
4. Only then is Kasa offered to venues with that device family.

Until step 4, Kasa can run **only** on the Hopsira demo branch and in pilots where the venue's müşavir has signed off in writing. [R D1]

## 6. Offline

The till must keep taking orders when the internet drops. [R §4.7] The ÖKC itself keeps working offline. [F]

- POS PWA caches menu, prices, taxes, staff PINs (hashed), active orders.
- Order numbers: on pairing and every morning, the device reserves a block (for example 100 numbers) from `order_number_block`. Offline orders use the block; collisions are impossible across devices.
- Offline queue in IndexedDB: each order and status change has a `clientOrderId` and idempotency key; replayed in order on reconnect. Server rejects stale `expectedSeq` and the device re-syncs.
- KDS on the same local network keeps working only if it reaches the API. [P] Local-network peer mode (POS → KDS directly) is a later option, not MVP.
- Guest alerts need the internet; offline orders get no guest page until sync. The cashier screen shows "Çevrimdışı: misafir bildirimleri durdu" in red.
- Loyalty scans offline: card QR is recorded with the order; the stamp is awarded on sync.

## 7. Management (dashboard)

Menu (categories, products, images, prices, branch overrides, availability), modifiers, discounts with role rules, taxes (VAT groups mapped to ÖKC VAT departments per vendor), branches, employees and PINs, roles, devices, loyalty programme, card lookup, branding, review links, prep-time defaults per product and per branch. [R]

Menu import: CSV template (category, name, price, VAT, station, modifiers). [P]

## 8. Reports

| Report | Definition | Export |
|---|---|---|
| Sales by day / week / month | Sum of completed − refunded totals (Kasa) | CSV, XLSX |
| Order count | Orders reaching completed, by source | CSV |
| Average order value | Sales ÷ completed orders (Kasa) | — |
| Popular products | Quantity and revenue by product | CSV, XLSX |
| Peak hours | Orders per hour of day, heatmap by weekday | — |
| Branch comparison | All of the above side by side | XLSX |
| Average preparation time | created → ready, median and p90 | CSV |
| Delayed orders | ready_at − created_at > target | CSV |
| Completed orders | count and share of created | — |
| Scan rate | orders with ≥ 1 guest session ÷ orders | — |
| Alert acknowledgement | acked ÷ ready with a verified session, by platform | — |
| Stamps awarded, rewards redeemed | from the ledger | CSV |
| Returning cards | cards with ≥ 2 stamps in 30 days | — |

Reports never show personal data; cards are shown by short code only. Kasa sales figures are management figures, not the fiscal record (that is the ÖKC's Z report). [R D1]

## 9. Hardware

| Item | Day one for Kasa | Notes |
|---|---|---|
| Android tablet 10"+ | Yes | Cashier |
| Supported YN ÖKC | Venue already owns one | Must be on the supported list |
| KDS screen (tablet or TV + stick) | Recommended | Or split layout |
| 80 mm ESC/POS network printer | Optional | Kitchen tickets, order tickets with QR |
| Cash drawer | Venue's existing, driven by ÖKC or printer | — |
| Customer display | Optional | For the per-order QR |

## 10. Permissions on the POS

See the full matrix in `12-security-and-privacy.md` §3. Cashier: take orders, Ready, Complete, cancel unpaid orders, link cards, redeem rewards. Manager: everything plus discounts above the cashier limit, cancel paid orders, refunds, stamp corrections, menu edits.
