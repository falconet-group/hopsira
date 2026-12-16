# 09 · Loyalty and wallet integration

Founder decision D4: each venue uses **its own Apple Developer account**; Hopsira signs and updates passes as the venue's Service Provider. Every guest can use the **web card**, wallet or not. Research: `research/research-wallets.md`.

## 1. Model

```mermaid
flowchart LR
    P[Loyalty programme<br/>per restaurant] --> C[Card<br/>opaque token + short code]
    C --> L[Stamp ledger<br/>append-only]
    O[Completed order] -->|one earn per order| L
    R[Refund / cancel] -->|reverse| L
    X[Redemption] -->|redeem| L
    M[Manager correction] -->|adjust + reason + audit| L
    C --> WC[Web card<br/>every phone]
    C --> AP[Apple Wallet pass<br/>venue's own Apple account]
    C -.flag off in TR.-> GW[Google Wallet object]
```

- A card belongs to one restaurant (all its branches). No personal data on the card: no name, no phone, no e-mail. [R §7]
- The card's identity is a random 32-byte token (stored hashed) plus a 6-character short code unique per restaurant for typing at the till.
- Balance = earned − reversed + adjustments − (redemptions × stamps required). Computed in the same transaction that writes the ledger. [R L-3, L-4]

## 2. Earning, reversing, redeeming

| Event | Rule | Ledger |
|---|---|---|
| Order Completed with a linked card | Programme active and the qualifying rule passes (any completed order; or Kasa total ≥ minimum) | `earn +1`, key `earn:{orderId}`; unique per order |
| Card linked after completion | Allowed for 2 hours after completion (guest claim or cashier) | Same `earn` row; still unique per order |
| Order Cancelled or Refunded after an earn | Automatic | `reverse −1`, key `reverse:{orderId}` |
| Redemption | Balance ≥ stamps required; cashier action | `redeem` with `delta = −stampsRequired`, linked to the order where it was used |
| Manager correction | Manager or owner, reason required | `adjust ±n`; audit log entry |
| Reversal leaves the balance negative (stamp already redeemed) | Allowed; card shows 0 and future stamps fill the debt first [P] | — |

## 3. Linking a card to an order

From the brief: scanning the public venue QR never identifies a returning guest. [R L-6]

| Method | How | Trust | Phase |
|---|---|---|---|
| **Cashier scans** | Card QR content `HPC1.{restaurantShort}.{cardToken}`; tablet camera or 2D scanner; or the cashier types the 6-character code | Cashier sees the guest present | 4 (primary) |
| **Guest claims** | From a *verified* guest session (per-order QR or number + check code) on a device holding the card: "Damgamı ekle" | Verified session proves the guest held the order token | 4 (fallback) |
| Device-remembered card | Only identifies which card to use for a claim; never awards by itself | — | 4 |

One card per order (`order_card_link` primary key on order). Linking a second card is refused: "Bu siparişe zaten bir kart bağlı."

Abuse controls: max 1 earn per card per 10 minutes per branch [P]; cards with abnormal patterns are flagged to the manager, never silently blocked.

## 4. Apple Wallet: per-venue account (D4)

### 4.1 Why

Apple's developer agreement allows passes only under the member's own brand and forbids signing a third party's pass; App Review Guideline 1.5 asks for a certificate assigned to the brand owner. The agreement allows a Service Provider acting on the member's behalf under a written agreement. [F wallets A2] So each venue owns its Pass Type ID; Hopsira holds the signing key on the venue's behalf.

The Hopsira demo venue and Hopsira's own test cards use Hopsira's own Apple membership (Hopsira brand).

### 4.2 Venue onboarding wizard (dashboard → Sadakat → Apple Wallet)

Shown to the owner in the section 10 hand-off format. The wizard keeps state in `apple_wallet_account.status`.

**Step 1 · Apple Developer membership**

1. **Where:** https://developer.apple.com/programs/enroll/
2. **What:** "Start your enrollment", enrol as an **Organization**.
3. **How:** company legal name exactly as registered; a D-U-N-S number (free lookup: https://developer.apple.com/support/D-U-N-S/); pay 99 USD per year (shown in local currency).
4. **Result:** Apple confirms the membership by e-mail (can take days).
5. **Check:** you can sign in at https://developer.apple.com/account and see "Certificates, Identifiers & Profiles".
6. **Back to Hopsira:** tick "Üyeliğim aktif" in the wizard and enter your Team ID (Membership details page).

**Step 2 · Service Provider agreement**

The owner accepts Hopsira's Service Provider terms for Apple Wallet (wording from the lawyer, Q3). Stored with timestamp and version.

**Step 3 · Pass Type ID**

1. **Where:** Certificates, Identifiers & Profiles → Identifiers → "+".
2. **What:** "Pass Type IDs" → Continue.
3. **How:** Description "Hopsira loyalty"; Identifier exactly as the wizard shows, e.g. `pass.tr.{venue-slug}.loyalty`.
4. **Result:** the identifier appears in the list.
5. **Check:** the wizard asks for the identifier and validates its format.
6. **Back to Hopsira:** paste the identifier into the wizard.

**Step 4 · Certificate**

1. The wizard shows a **CSR file** generated by Hopsira's signer (the private key never leaves the signer). Download it.
2. **Where:** Identifiers → your Pass Type ID → "Create Certificate".
3. **What:** upload the CSR → Download the `.cer`.
4. **Result:** a `pass.cer` file.
5. **Check:** the wizard verifies the certificate matches the CSR, the Team ID and the Pass Type ID, and reads its expiry date.
6. **Back to Hopsira:** upload the `.cer` in the wizard. Never send it, or any key, by chat or e-mail.

**Step 5 · Test pass**

The wizard issues a test card to the owner's iPhone. Status becomes `active` after the owner confirms it appeared in Wallet.

Certificate expiry: the dashboard warns 30, 14 and 3 days before `cert_expires_at`; renewal repeats step 4. [P]

### 4.3 Pass content (storeCard)

Images: icon, logo, strip at @2x and @3x within Apple's sizes (icon 38×38 pt, logo up to 160×50 pt, strip 375×144 pt). [F wallets A1] Generated art may be the strip image only; every field stays readable text. [R §8]

```json
{
  "formatVersion": 1,
  "passTypeIdentifier": "pass.tr.kahve-duragi.loyalty",
  "teamIdentifier": "ABCDE12345",
  "serialNumber": "0193b7a4-…",
  "organizationName": "Kahve Durağı",
  "description": "Kahve Durağı damga kartı",
  "logoText": "Kahve Durağı",
  "foregroundColor": "rgb(255,255,255)",
  "backgroundColor": "rgb(17,17,17)",
  "labelColor": "rgb(255,90,32)",
  "storeCard": {
    "headerFields": [ { "key": "stamps", "label": "DAMGA", "value": "3/8" } ],
    "primaryFields": [],
    "secondaryFields": [ { "key": "reward", "label": "ÖDÜL", "value": "1 kahve bizden" } ],
    "auxiliaryFields": [ { "key": "code", "label": "KART KODU", "value": "K7Q2MX" } ],
    "backFields": [
      { "key": "rewardReady", "label": "Ödül", "value": "—",
        "changeMessage": "Ödülün hazır: %@" },
      { "key": "terms", "label": "Koşullar", "value": "…" },
      { "key": "contact", "label": "İletişim", "value": "Kahve Durağı · … · Teknik destek: Hopsira" },
      { "key": "privacy", "label": "Gizlilik", "value": "Kartta adın ya da telefonun yok. …" }
    ]
  },
  "barcodes": [ { "format": "PKBarcodeFormatQR", "message": "HPC1.kd.Xk…", "messageEncoding": "iso-8859-1", "altText": "K7Q2MX" } ],
  "webServiceURL": "https://{APP_ORIGIN}/wallet/apple",
  "authenticationToken": "…32+ chars, per pass…",
  "locations": [ { "latitude": 40.987, "longitude": 29.025, "relevantText": "Kahve Durağı yakında · 5 damga kaldı" } ]
}
```

- `changeMessage` only on "reward ready", not on every stamp: Apple's guidelines reserve change messages for time-critical information and forbid marketing. [F wallets A3, P]
- Back fields carry the contact information Apple requires. [F]

### 4.4 Updates

1. Stamp written → outbox `loyalty.balance_changed` → worker.
2. Worker marks `pass_update(card_id)` and sends an **empty APNs push** with the venue's Pass Type ID certificate to each registered device token (production APNs only). [F]
3. Device calls "list updated" then "get latest pass"; the API asks the signer for a fresh `.pkpass`.
4. APNs "invalid token" → delete the registration.

Endpoints in `06-api-design.md` §5.

### 4.5 Location relevance

Up to 10 `locations` per pass: the restaurant's branches nearest the guest's most-used branch (from card history). `relevantText` is short and factual. [F wallets A4]

What it really does: iOS may *suggest the pass on the Lock Screen* near those places. It sends no notification, the guest can switch it off per pass, and Apple guarantees nothing. [F] Product copy never says "we'll remind you". [R §4.6]

## 5. Web card

- Created on the guest page; card token stored in `localStorage` and an HttpOnly cookie scoped to the card path. [P]
- `/c` shows the card for every restaurant whose card is on this device.
- "Ana ekrana ekle" makes it an icon on the home screen (iPhone: Share → Add to Home Screen; iOS 26 opens it as a web app). [F notifications §1]
- Lost phone = lost web card, unless the guest also added it to Apple Wallet. A future "move card" with a one-time code between devices is a proposal for phase 7.

## 6. Google Wallet (behind a flag, off in Türkiye)

Google Wallet is not listed as available in Türkiye. [F wallets B6] Design kept ready for when it is, or for foreign guests:

- One issuer account (Hopsira) with one LoyaltyClass per restaurant; Google's terms allow aggregators. [F]
- Save link `pay.google.com/gp/v/save/{JWT}` signed by a service account, JWT under ~1,800 characters. [F]
- Stamp updates: PATCH `loyaltyPoints.balance`; notify only on reward ready (limit 3 notifications per pass per 24 h). [F]
- Nearby notifications via `merchantLocations` (≤ 10), Google-controlled, need the guest's always-on location permission for Wallet. [F]

Flag `wallet.google` stays off until a real Turkish Android device can save a pass in testing.

## 7. Security

| Threat | Control |
|---|---|
| Card QR screenshot shared | One earn per order; rate limit per card; cashier sees the stamp history when scanning |
| Guessing short codes | 6 chars from 32 → ~1 billion per restaurant; lookups rate-limited per device |
| Stolen pass auth token | Per-pass token, hashed at rest, rotated never (Apple forbids changing it) [F]; registration only adds a push token, reveals nothing |
| Leaked venue signing key | Keys encrypted with `WALLET_KEK`, decrypted only inside the signer on a private network; signer exposes only "sign this pass for card X" |
| Personal data | None on cards, barcodes, JWTs or URLs [R] |

## 8. Open items

- Q3: Service Provider agreement wording (lawyer).
- Whether Apple accepts this model in practice: ask Apple Developer Support with the first pilot venue before scaling. [Q]
- TRY price of the Apple membership (shown during enrolment). [F unverified]
