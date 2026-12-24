# Hopsira financial dashboard

**Last updated: 16 December 2026.** **Actuals: none yet.**

There are no paying venues, and no expense or cash records have been provided. The "Actual" column stays empty until real figures arrive. The "Plan" columns come from the realistic scenario in [hopsira-financial-model.xlsx](hopsira-financial-model.xlsx). They are **not current results**.

Money: TL excluding KDV. USD at the TCMB buying rate of the date shown: 51.1883 on 16.12.2026.

## Headline KPIs

| KPI | Actual (Dec 2026) | Plan, Jun 2027 | Plan, Dec 2027 | Plan, Dec 2028 | Definition |
|---|---|---|---|---|---|
| Paying venues | 0 | 7 | 95 | 557 | End of month |
| Free active venues | 0 (demo only) | 136 | 621 | 1,252 | End of month |
| MRR | 0 | 9,882 TL ($179) | 140,181 TL ($2,317) | 901,164 TL ($12,415) | Paying venues × ARPU, excl. KDV |
| ARR | 0 | 118,581 TL | 1,682,172 TL | 10,813,966 TL | MRR × 12 |
| Revenue, year to date | 0 | 14,983 TL (Jan–Jun) | 440,437 TL | — | Recognised subscription revenue |
| Gross profit (month) | — | −4,202 TL | 67,961 TL | 590,318 TL | Revenue − cost of revenue |
| Gross margin | — | negative | 48% | 66% | Gross profit ÷ revenue |
| Operating expenses (month) | **not provided** | 91,797 TL | 182,288 TL | 285,737 TL | Incl. Bağ-Kur and placeholder marketing; no founder pay |
| EBITDA / net profit (month) | **not provided** | −95,999 TL | −114,327 TL | +304,581 TL | No tax while losses are carried forward |
| Cash balance | **not provided** | — | — | — | Bank + cash |
| Cumulative cash need (from Jan 2027) | — | −483,476 TL | −1,166,065 TL | −150,161 TL | Lowest point −1.40 M TL in April 2028 |
| ARPU | — | 1,411 TL | 1,476 TL | 1,617 TL | MRR ÷ paying venues |
| CAC | — | — | 7,577 TL (year 1) | 3,985 TL (year 2) | (Marketing + onboarding + commission) ÷ new paying venues |
| LTV, blended | — | — | 27,117 TL | — | Contribution 949 TL ÷ 3.5% churn |
| LTV ÷ CAC | — | — | 3.6 | 6.8 | |
| Monthly paid churn | — | 3.5% (assumption) | 3.5% | 3.5% | Paying venues lost ÷ paying venues at start of month |
| Break-even paying venues | — | 15 / 40 / 61 / 166 | | | Running costs / + Bağ-Kur / + marketing / + one hire at 100k TL (placeholder) |

**With the founding offer (proposal P-09, not approved):** lowest cumulative cash about −549k TL (Oct 2027) instead of −1.40 M TL; MRR Dec 2028 955,465 TL; first EBITDA-positive month unchanged (May 2028). See report §9.7a.

The June 2027 year-to-date revenue is the sum of the plan's January–June MRR: 0 + 0 + 0 + 1,058 + 4,089 + 9,882.

## Price list in force

| Plan | TL / month + KDV | KDV dahil | Approved |
|---|---|---|---|
| Ücretsiz | 0 | 0 | yes |
| Başlangıç | 1,049 | 1,258.80 | yes |
| Pro | 2,699 | 3,238.80 | yes |
| Kurumsal | by quote | — | yes |
| Kasa | 2,149 / branch on top of Pro | 2,578.80 | proposal |

Next quarterly price review: before 1 April 2027 (D6).

## Rates used

| Rate | Value | Date |
|---|---|---|
| USD/TRY (buying) | 51.1883 | 16.12.2026 |
| EUR/TRY (buying) | 54.8850 | 16.12.2026 |
| TÜFE, annual | 30.08% | Nov 2026 |
| TCMB policy rate | 36% | 10.12.2026 |
| KDV | 20% | — |
| Corporate tax | 25% | 2026 |

## Waiting for inputs

These are the inputs that would turn the "Actual" column on:

- Cash balance.
- The monthly expense list.
- Founder count and Bağ-Kur.
- Salaries.
- The marketing budget.
- Pilot results: venues, conversion, support minutes.

## Update procedure

When new expenses, revenue, customers or prices arrive:

1. Record them in `decision-log.md` (prices) or the expense list (costs).
2. Update the Inputs sheet.
3. Re-run `model/build_model.py`.
4. Refresh this table.
5. Mark every number with its date.
