# 5. Financial plan

> **Superseded in part (16 December 2026).** The founders approved the platform specification in [`docs/spec/`](spec/). Where this document and the spec disagree, the spec wins. The conflicts are listed in [`09-discovery-report.md`](09-discovery-report.md) §2.

> The cost lines here predate the POS, loyalty and games. Updated costs: [`spec/02-business-model.md`](spec/02-business-model.md) §5–6.


All figures are in euro and exclude VAT. Every number here is a planning assumption, not a forecast backed by data. The pilot exists to replace them.

## 5.1 Assumptions

| Assumption | Conservative | Base | Ambitious |
|---|---|---|---|
| New active venues per month by month 12 | 60 | 150 | 300 |
| Active venues (free + paid) at month 12 | 350 | 900 | 1,800 |
| Share of active venues that pay at month 12 | 20% | 28% | 33% |
| Paying venues at month 12 | 70 | 250 | 600 |
| Plan mix of paying venues (Basic / Pro) | 85 / 15 | 80 / 20 | 75 / 25 |
| Blended revenue per paying venue per month | €23.50 | €25.00 | €26.50 |
| Monthly churn of paying venues | 4.5% | 3.5% | 3.0% |
| Enterprise contracts by month 12 | 0 | 2 at €300 / month | 5 at €400 / month |

Blended revenue is the plan mix applied to €19 and €49.

## 5.2 Monthly recurring revenue at month 12

| | Conservative | Base | Ambitious |
|---|---|---|---|
| Subscriptions | 70 × €23.50 = €1,645 | 250 × €25.00 = €6,250 | 600 × €26.50 = €15,900 |
| Enterprise | €0 | €600 | €2,000 |
| **MRR** | **€1,645** | **€6,850** | **€17,900** |
| **Annual run rate** | **€19,740** | **€82,200** | **€214,800** |

The WhatsApp add-on, printed kits and white-label are left out. They are upside.

## 5.3 Base scenario by quarter

| | Q1 | Q2 | Q3 | Q4 |
|---|---|---|---|---|
| Active venues, end of quarter | 20 | 150 | 450 | 900 |
| Paying venues, end of quarter | 0 | 40 | 120 | 250 |
| MRR, end of quarter | €0 | €1,000 | €3,300 | €6,850 |
| Revenue in the quarter (approx.) | €0 | €1,500 | €6,500 | €15,200 |

First-year revenue in the base case is roughly €23,000. Year one is about proving conversion and retention, not profit.

## 5.4 Costs

| Cost | Monthly, year one | Notes |
|---|---|---|
| Hosting, database, realtime, monitoring | €50-150 | Grows slowly with venues |
| Domain, email, tools | €40 | |
| Printed kits | €3-5 per venue | Poster, table cards, sticker |
| Instagram and Google ads | €200-500 | From month 3 |
| Accountant, company running costs | €100-200 | Depends on company type |
| Payment and invoicing fees | About 3-4% of revenue | |
| Field sales commission | One month of subscription per paid venue | Variable |
| One-off: company setup, trademark, KVKK documents | €800-1,500 total | |

Cash cost excluding founder salaries: about €600-1,200 a month in year one, roughly €10,000-15,000 for the year including one-offs.

Salaries are the real cost. If a developer is hired rather than a founder building the product, add that salary. This plan assumes the founders build and sell.

## 5.5 Break-even

| Break-even on | Paying venues needed |
|---|---|
| Running costs only (about €1,000 / month) | About 40 |
| Running costs plus one full-time salary (about €3,500 / month total) | About 140 |
| Running costs plus a team of three (about €9,000 / month total) | About 360 |

In the base scenario, running costs are covered around month 6 and one salary around month 10.

## 5.6 Sensitivities

| If this changes | Effect |
|---|---|
| Free to paid conversion falls from 28% to 15% | Month-12 MRR drops by about 40%. Response: lower the free limit or add a time limit to the free plan |
| Churn rises from 3.5% to 6% | A venue is worth about €415 instead of €715. Response: annual plans, POS integration to raise switching cost |
| The lira weakens against the euro and we cannot reprice | Revenue in euro shrinks while most costs are in lira too, so margin holds better than revenue. Response: quarterly lira price review written into the terms |
| A chain of 20 branches signs | Adds about €1,000 MRR in one deal. Chains deserve a dedicated effort from month 4 |

## 5.7 Funding need

The base plan can be bootstrapped with €10,000-15,000 of cash plus founder time. Outside money becomes worth discussing only after the pilot shows conversion above 20% and paid churn below 4%, at which point it buys field sales in more cities and faster POS integrations.
