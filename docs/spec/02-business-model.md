# 02 · Business model

Builds on `docs/02-business-model.md` and `docs/05-financial-plan.md`. Everything there still holds unless this file changes it. The changes come from the master brief (own POS, loyalty, games) and the founder decisions D1–D8 in `01-product-requirements.md`.

## 1. What changed

| Topic | Before (docs/02, docs/05) | Now | Tag |
|---|---|---|---|
| Product | One product: pager replacement | Three: Çağrı, Sadakat (loyalty), Kasa (POS) | R |
| Entry | Free tier of the pager product | Unchanged: free Çağrı is the door | R (D2) |
| "Changes nothing at the till" | Core promise | Still true for Çağrı and Sadakat. Not true for Kasa, which replaces the order-taking screen but keeps the ÖKC | R |
| Currency | Euro table copied from QRtake | Lira list prices, VAT on top, reviewed quarterly | R (D6) |
| Payments | Not in product | Still never: Hopsira takes no guest payments | R (D3) |
| POS vendors | Partners and a channel | Partners for Çağrı (API), competitors for Kasa. Keep both doors | P |
| Cost to serve | Under €1 per venue | Still near zero for Çağrı; Kasa adds support load and partner costs | P |

## 2. Customer segments

Unchanged from `docs/02` §2.2 for Çağrı. Kasa adds one segment:

| Priority | Segment | Product | Why |
|---|---|---|---|
| 1 | Independent coffee shops, street-food counters | Çağrı → Sadakat | Fast to adopt, owner decides alone |
| 2 | Small chains (3–30 branches) | Çağrı + Sadakat, later Kasa | Reports and consistency |
| 2 | New venues opening, or venues unhappy with their POS | **Kasa** | They are choosing a POS anyway; Hopsira bundles the guest experience |
| 2 | Food courts | Çağrı | One QR for many stalls |

## 3. Plans and prices

**Founder decision (16 December 2026):** the prices are QRtake's (€0, €19, €49, custom) converted to Turkish lira. [R D6]

**Conversion rule** [P]: `lira price = euro price × TCMB euro selling rate, rounded up to the next price ending in 49 or 99`, VAT added on top, reviewed at the start of each quarter, written into the terms.

Rate used: TCMB EUR ForexSelling **55.0290 TL** for 15.12.2026 (https://www.tcmb.gov.tr/kurlar/today.xml, fetched 16.12.2026). [F]

### 3.1 Çağrı (standalone)

| Plan | Euro (QRtake) | **Lira / month + VAT** | Lira / year (pay 10 for 12) + VAT | Branches | Orders / day (soft) | Staff devices | Included | Tag |
|---|---|---|---|---|---|---|---|---|
| **Ücretsiz** | €0 | **0 TL** | — | 1 | 50 | 1 | Guest page, Ready alert layers 1–2, staff screen, review button, Four in a Row against the computer | R (price), P (contents) |
| **Başlangıç** | €19 (= 1,045.55 TL) | **1,049 TL** | 10,490 TL | 1 | 250 | 2 | + TV board, branding, all games, basic reports | R (price), P (contents) |
| **Pro** | €49 (= 2,696.42 TL) | **2,699 TL** | 26,990 TL | 1 | 1,000 | 10 | + **Sadakat** (web card, Apple Wallet with the venue's own Apple account), reports and export, priority support | R (price), P (contents) |
| **Kurumsal** | Custom | **Teklif ile** | Custom | Many | Custom | Custom | + multi-branch views, SLA, onboarding, API | R |

Plan limits (branches, orders per day, staff devices) are QRtake's. [R from docs/02] The contents column and the annual discount are proposals. [P]

The lira figures are recalculated at each quarterly review; the website shows the current lira price only, never a euro price. [P]

Counting rule (from QRtake, kept): an order counts once, at its first Ready or Cancel. [R from docs/02]

**Limits are soft** [P]: nothing stops working in the middle of a rush. When a venue passes its daily limit the staff screen shows a quiet banner and the owner gets an e-mail. After 5 over-limit days in 30, the dashboard asks for an upgrade. Free-plan alerts keep working.

### 3.2 Kasa (POS)

| Plan | Price | Includes | Tag |
|---|---|---|---|
| **Kasa** per branch | Not decided (QRtake has no POS to copy). Working proposal: €39 → **2,149 TL** per branch per month + VAT, on top of Pro | Cashier, KDS, menu, reports, ÖKC integration, Pro features | P |

Kasa is sold only to venues whose ÖKC model is supported (K-6). No setup fee for the first 50 venues. [P]

### 3.3 Add-ons (later phases)

| Add-on | Pricing logic | Phase | Tag |
|---|---|---|---|
| SMS / WhatsApp alert pack | Pass-through message cost + margin, sold in packs | 7 | P |
| Printed kit | At cost; free with annual plans | 2 | P |
| Custom domain / white-label guest page | Kurumsal only | 7 | P |

Apple Developer membership is paid by the venue to Apple ($99 a year), not to Hopsira. Hopsira charges nothing extra for the Apple Wallet connection. [R D4, F]

## 4. Revenue streams

Same as `docs/02` §2.5, with Kasa added as a second subscription line and the "POS partner channel" kept for Çağrı integrations. Sponsored waiting screens stay excluded.

## 5. Unit economics (updated assumptions)

| Item | Çağrı / Sadakat | Kasa | Tag |
|---|---|---|---|
| Revenue per paying branch / month | €25 blended (unchanged) | €39 + Pro €49 = €88 | P |
| Cost to serve / month | Under €1 | €3–8 (support time, ÖKC vendor fees unknown) | P |
| Onboarding effort | 30 min remote or one visit | Half a day on site (menu import, ÖKC pairing, training) | P |
| Churn assumption | 3.5 % / month | 2 % / month (POS is sticky) | P |

## 6. Costs (updated for the platform)

Monthly, during build and pilot, inside the €500 ceiling (D8):

| Cost | Estimate | Tag |
|---|---|---|
| Hosting: app containers, managed Postgres, Redis, object storage | €40–150 | P |
| Error tracking, uptime monitoring | €0–30 (free tiers first) | P |
| Domain, e-mail | €10–20 | P |
| Hopsira's own Apple Developer membership (for the demo venue and testing) | $99 / year ≈ €8 / month | F (price), P (need) |
| Generated assets (Higgsfield, ElevenLabs) | Only after an approved quote per batch | R |
| Test devices (one low-end Android, one iPhone) | One-off, founders' decision | P |

One-off and professional: mali müşavir opinion on Q1–Q2, lawyer review of the Apple Service Provider terms and KVKK texts, trademark filing. Amounts to be quoted. [Q]

## 7. Defensibility (additions to docs/02 §2.9)

1. **The guest relationship:** a loyalty card that lives in the guest's wallet and on the web brings the guest back to the venue, not to a marketplace.
2. **The waiting minute:** games and the venue's own offers make the wait a branded moment no pager can offer.
3. **Fiscal integration:** once Kasa is wired to the ÖKC families venues use, switching costs rise.
4. **Honesty about alerts:** a product that says exactly when the phone rings builds trust competitors lose the first time a phone stays silent.

## 8. Metrics

Unchanged from `docs/03` §3.8, plus: stamps per 100 orders, cards created per 100 orders, returning card rate at 30 days, rewards redeemed, Four in a Row and Snake sessions per 100 orders, alert acknowledgement rate by platform.
