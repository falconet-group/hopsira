# 03 · User journeys

One journey per person who touches Hopsira. Screen-level detail for the guest is in `08-customer-experience.md`; the cashier and kitchen detail is in `07-pos-specification.md`.

## 1. Guest

### 1.1 First visit, Çağrı venue, per-order QR (best path)

1. Orders and pays at the till as usual. [R D3]
2. Cashier creates the order on the staff screen; number 57 appears with a QR. The screen turns to the guest, or a printed ticket shows the QR.
3. Guest scans. The tracking page opens already linked to order 57: no typing. Session is **verified**.
4. Page asks for one tap: "Sesi aç · Hazır olunca çalsın" → audio unlocked, Wake Lock on. On Android a second card offers notifications.
5. Guest sits down. Watches the countdown, or opens Four in a Row (against the computer, or a friend at the same branch).
6. Countdown reaches zero → "Neredeyse hazır" with a soft sound. [P G-10]
7. Cashier taps Ready → full-screen "Hop! Sıran geldi · 57 · Teslim: Bar" with sound and (Android) vibration. Game is paused underneath.
8. Guest taps "Geliyorum". Staff screen shows 57 as acknowledged.
9. Pickup. Cashier taps Completed. Guest page shows thank-you, the review button and the loyalty offer.
10. Guest taps "Kartını al" → web card created (no name, no phone) and saved on this device; on iPhone, "Add to Apple Wallet" if the venue has connected its Apple account. First stamp is added because the session is verified and this order is Completed.

### 1.2 First visit, typed number (fallback path)

1. Guest scans the counter poster QR → branch landing page.
2. Types the number from the receipt; where the venue prints check codes, also the 2 characters.
3. Number + check code → verified session, same as 1.1. Number only → **reduced view**: status, ETA and Ready alert only; no "Geliyorum", no stamp claim. A line explains how to get the full view ("Kasadaki QR'ı okut").
4. Wrong number → "Bu numarayı bulamadık. Fişteki numarayı kontrol et." Five failures in a minute → short wait. Expired (other business day) → "Bu sipariş bugüne ait değil." Collected → "Bu sipariş teslim edildi."

### 1.3 Returning guest with a card

1. At the till, the guest opens the Apple Wallet pass (or the web card) and shows the QR.
2. Cashier scans it with the tablet camera, or types the 6-character short code. The card is linked to the order.
3. Flow continues as 1.1. On Completed, the stamp is added automatically; the Apple pass updates within seconds; the web card updates on next open.
4. At the threshold, the card shows "Ödülün hazır". Cashier redeems on the next order (Kasa) or from the staff screen; redemption is recorded.

### 1.4 Guest whose order is cancelled

Full-screen message "Siparişin iptal edildi · Kasaya uğrar mısın?" No review prompt, no loyalty offer. Any stamp already given is reversed (refund case).

### 1.5 Four in a Row with a friend

1. Guest A opens Four in a Row → "Arkadaşınla oyna" → room code 4 digits + QR.
2. Guest B (same branch, own order or no order) scans or types the code.
3. They play. If either order becomes Ready, that guest sees the Ready takeover; the game pauses for both; the other sees "Rakibinin siparişi hazır" and can wait 60 s or end.
4. "Tekrar" offers a rematch.

## 2. Cashier (Çağrı)

1. Opens the staff screen on a paired device, enters a PIN.
2. For each order: taps "Yeni sipariş" (or types the till receipt number), picks the prep time if different from default, turns the screen or prints the ticket.
3. Watches tiles. Taps Ready when the order is up. Taps Completed at handover.
4. Checks the "Görmedi" (not acknowledged) strip and calls those numbers aloud.
5. Scans loyalty cards when a guest offers one.
6. End of day: business day closes automatically at the branch cut-off time.

## 3. Cashier and kitchen (Kasa)

See `07-pos-specification.md` §3 and §4. In short: cashier builds the order, sends it to the ÖKC for payment, the order appears on the kitchen display, kitchen bumps it to Ready, the guest's phone rings, cashier completes it, stamp awarded.

## 4. Owner or manager

### 4.1 Onboarding (self-serve, Çağrı)

1. Website → "Ücretsiz başla" → e-mail, password, venue name, city. E-mail verification.
2. Wizard: logo, colour, pickup point text, Google review link (with a helper to find it), default prep time.
3. Prints the poster and table card (PDF from templates with the real branch QR).
4. Pairs the staff device: dashboard shows a 6-character pairing code valid 10 minutes; the device opens `/pair`, enters the code.
5. "Test it now": the wizard creates a demo order, the owner scans with their phone, taps Ready on the staff screen, hears it ring.

### 4.2 Daily

Opens the dashboard: orders today, average preparation time, share ready on time, scan rate, not-acknowledged count, stamps and rewards, review taps. One "what to do" line when something is off ("Tarama oranı %35: kasada QR'ı göstermeyi hatırlat").

### 4.3 Loyalty set-up

1. Sets stamps needed (default 8), reward text ("1 kahve bizden"), qualifying rule (any completed order, or minimum amount on Kasa).
2. Optional: connects Apple Wallet through the guided wizard in `09-loyalty-wallet-integration.md` §4.
3. Watches cards, stamps, redemptions. Corrects a stamp with a reason when needed.

### 4.4 Kasa set-up

Menu import (CSV template or manual), taxes, modifiers, ÖKC pairing with the integration partner's steps, staff PINs, kitchen display pairing. On-site the first time. [P]

## 5. Hopsira admin

1. Signs in with e-mail, password and mandatory TOTP.
2. Sees restaurants, plans, usage, alert health by platform, open support requests.
3. Can change a plan, suspend a restaurant (guest pages show a neutral "Şu an hizmet dışı" message, staff see why), toggle feature flags, read audit logs.
4. Support impersonation: reason required, 30 minutes, read-only unless escalated by a second admin. Every action is audited. [P]

## 6. Journey diagram: guest and staff together

```mermaid
sequenceDiagram
    participant Guest
    participant Page as Guest page
    participant API as Hopsira API
    participant Staff as Staff screen / KDS
    Staff->>API: POST order (branch, number 57, prep 6 min)
    API-->>Staff: order + per-order QR token
    Guest->>Page: scans per-order QR
    Page->>API: POST guest session (token)
    API-->>Page: session (verified) + order state
    Page->>API: GET SSE stream
    Guest->>Page: taps "Sesi aç"
    Staff->>API: PATCH status Ready
    API-->>Page: SSE event status=Ready
    API-->>Guest: Web Push (if subscribed)
    Page->>Guest: full-screen alert + sound
    Guest->>Page: "Geliyorum"
    Page->>API: POST ack
    API-->>Staff: tile shows acknowledged
    Staff->>API: PATCH status Completed
    API-->>Page: thank-you, review, card offer
```
