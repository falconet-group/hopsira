# Financial decision and pricing-change log

Newest first. Every entry states who decided it, where it is recorded, and its status:

| Status | Meaning |
|---|---|
| **APPROVED** | A founder decision |
| **PROPOSED** | A CFO recommendation awaiting a founder decision |
| **REJECTED** | Proposed and declined |
| **SUPERSEDED** | Replaced by a later decision |

## Proposed (16 December 2026, CFO audit)

| ID | Proposal | Reason | Profit effect | Status |
|---|---|---|---|---|
| P-01 | Quarterly price review: lira price rises by the **higher of** the EUR/TRY change and the TÜFE change, instead of following the euro only | Euro-pegged prices lost about 16% in real terms over the last 12 months (EUR +9.51% vs TÜFE +30.08%). Lira costs follow TÜFE | Up to about 35% more revenue per venue by month 24 if TÜFE stays near 30%, before any extra churn | PROPOSED |
| P-02 | Ücretsiz: cap at 30 orders/day, self-serve setup only (no visit, PDF kit), Hopsira branding, no TV board. Every new venue gets a 30-day full Başlangıç trial | 50/day may cover most small cafés. Onboarding free venues is the largest acquisition cost: 394k TL in the realistic year 1 | Cuts year-1 CAC roughly in half; raises the paid share | PROPOSED, after a district order count |
| P-03 | Launch Pro at 2,199 TL + KDV; test against 2,699 with the first pilots | Pro's main extra is loyalty, which Turkish tools sell for 299–1,290 TL | −21% gross profit per Pro venue; expected higher Pro take-up and ARPU | PROPOSED |
| P-04 | Kasa: an all-in "Kasa paketi" at about 3,490 TL per branch (Pro features + ÖKC integration) plus a 4,990 TL one-time setup fee (waived on annual). Replaces "2,149 on top of Pro" and the "no setup fee for the first 50" idea | Pro + Kasa at 4,848 is 54–79% above Adisyo Pro with ÖKC. A half-day go-live costs about 4,000 TL | Competitive price; setup cost recovered | PROPOSED, after the ÖKC vendor's fee is known |
| P-05 | Kurumsal floor price: Pro × branches, −10% from 3 branches and −15% from 10; annual contract; onboarding by quote; minimum 3 branches | There is no floor today | Protects margin in the first chain deal | PROPOSED |
| P-06 | Show prices as "X TL + KDV (Y TL KDV dahil)" | Rivals mostly show a bare figure | Neutral; fewer objections | PROPOSED |
| P-07 | Annual plans paid by bank transfer (EFT/havale); cards for monthly plans only | Card fee is 4.29% of the KDV-inclusive amount, about 5.15% of net revenue | +5% margin on annual revenue | PROPOSED |
| P-08 | Keep "pay 10 for 12" on annual plans | At a 36% policy rate it is a 4.4% discount against flat monthly prices and 7.5% against euro-indexed ones. Cash up front lowers the funding need | Neutral to positive | PROPOSED (confirms the spec proposal) |

## Proposed (17 December 2026, offer design)

| ID | Proposal | Reason | Profit effect | Status |
|---|---|---|---|---|
| P-09 | **"Kurucu Mekan" launch offer**, first 100 venues only: Pro (Çağrı + Sadakat) for 12 months at **19,990 TL + KDV** (23,988 TL with KDV), paid up front by EFT. Includes an in-person setup visit and printed kit. 30-day money-back guarantee. Price fixed for 12 months, then the normal Pro annual price under P-01 | Most cafés will not pay 2,699 a month, but Başlangıç monthly is the least profitable paid sale: about 8,224 TL of gross profit in year 1 after 3.5%/month churn. A year of Pro costs less than a pager set (about 24,200 TL) | About 16,426 TL gross profit per venue in year 1 (1,369 TL/month, 82% margin): about **2× a Başlangıç monthly venue**. Cash arrives up front, there is no card fee and no churn for 12 months. Below Pro monthly (about 22,455 TL in year 1) only if the venue would have bought Pro monthly. **Modelled (report §9.7a):** realistic funding low point −0.55 M TL instead of −1.40 M TL; 2027 EBITDA −36k TL, 2028 EBITDA +227k TL | PROPOSED, test with the first pilots |
| P-10 | In-person setup only for paid plans: **1,490 TL + KDV one-off** on monthly plans, free on annual. Ücretsiz stays self-serve (see P-02) | Visits and printed kits are the largest acquisition cost. A setup fee recovers them and steers venues to annual | Recovers the visit cost on monthly sales; raises the annual share | PROPOSED |

## Approved

| Date | ID | Decision | Source |
|---|---|---|---|
| 16.12.2026 | D6 | Prices in TL, VAT on top, reviewed quarterly. Ücretsiz 0, Başlangıç 1,049, Pro 2,699 per month, Kurumsal by quote. Rule: euro price × TCMB EUR selling rate, rounded up to an ending of 49 or 99. Rate 55.0290 (15.12.2026) | spec/01 §1, spec/02 §3 |
| 16.12.2026 | D8 | Budget for paid services: up to €500 a month during build and pilot, each paid action approved separately | spec/01 §1 |
| 16.12.2026 | D3 | Hopsira processes no guest payments | spec/01 §1 |
| 16.12.2026 | D4 | Apple Wallet through each venue's own Apple Developer account; the venue pays Apple $99/year | spec/01 §1 |
| 16.12.2026 | — | Loyalty is a Pro feature; Kasa is a separate per-branch plan | spec/01 D6 |
| Before 16.12.2026 | — | Plan structure and limits copied from QRtake (50 / 250 / 1,000 orders per day; 1 / 2 / 10 devices) | docs/02 §2.4 |

## Superseded

| Date | Decision | Replaced by |
|---|---|---|
| Dec 2026 | Euro price list (€0 / €19 / €49) | D6 lira list |
| Dec 2026 | docs/05 cost and forecast assumptions (€25 ARPU, under €1 cost to serve, 250 paying venues at month 12) | This audit, `financial-master-report.md` §9.7 |
