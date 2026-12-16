# 2. Business model

> **Superseded in part (16 December 2026).** The founders approved the platform specification in [`docs/spec/`](spec/). Where this document and the spec disagree, the spec wins. The conflicts are listed in [`09-discovery-report.md`](09-discovery-report.md) §2.

> Current plans and lira prices: [`spec/02-business-model.md`](spec/02-business-model.md).


## 2.1 What Hopsira is

A subscription service that lets a counter-service venue call guests to collect their order through the guest's own phone. The venue pays monthly or yearly. Guests never pay and never install anything.

**Promise to the venue:** "Sen otur, telefonun seni çağırsın." Fewer shouted numbers, no pagers to buy or lose, a calmer counter, and more Google reviews.

**Promise to the guest:** "Hop! Sıran geldi." Sit where you like; your phone tells you the moment it is ready.

## 2.2 Customer segments

| Priority | Segment | Why it fits | How we reach it |
|---|---|---|---|
| 1 | Independent coffee shops and third-wave cafes | Counter service, long drink queues, owner decides alone | Instagram, walk-ins, WhatsApp |
| 1 | Burger, döner, pide and street-food counters | Number shouting is the norm, big peaks | Walk-ins, local food groups |
| 2 | Small chains (3-30 branches) | One decision covers many venues, want consistency and reports | Direct outreach to operations managers |
| 2 | Food courts and food halls | One QR for every stall is a clear advantage | Mall and hall management |
| 3 | Table restaurants with a waiting list | Uses the waitlist ("sıra") mode | After MVP |
| 3 | Non-food queues: pharmacies, barbers, clinics, car washes, service desks | Same mechanic, different wording | Later, as a second vertical |

## 2.3 Value proposition against the alternatives

| | Shouting | Pagers | QR ordering suites | Hopsira |
|---|---|---|---|---|
| Upfront cost | None | Hardware set | Setup and training | None |
| Works on terrace or upstairs | No | Limited range | Yes | Yes |
| Runs out at peak | No | Yes | No | No |
| Changes how the venue takes orders | No | No | Yes | No |
| Time to go live | n/a | Days | Days to weeks | Minutes |
| Collects reviews, shows wait data | No | No | Sometimes | Yes |

## 2.4 Pricing

Decision from the founders: use the same price structure as QRtake.

| Plan | Price | Locations | Orders per day | Staff devices | Support |
|---|---|---|---|---|---|
| **Ücretsiz** (Free) | €0 | 1 | 50 | 1 | Email |
| **Başlangıç** (Basic) | €19 / month | 1 | 250 | 2 | Email |
| **Pro** (most popular) | €49 / month | 1 | 1,000 | 10 | Priority |
| **Kurumsal** (Enterprise) | Custom | Multiple | Custom | Custom | Priority, SLA, onboarding |

Counting rule, same as QRtake: an order counts once, at its first Ready or cancel alert.

Points to settle before the price page is published (details in [06-open-decisions.md](06-open-decisions.md)):

1. **Lira or euro.** Turkish venues expect lira prices and lira invoices. Recommended: publish a lira list price pegged to the euro figures and reviewed quarterly, charge in lira through a local payment provider, and add VAT on top.
2. **The second QRtake figure.** QRtake shows €29 beside €19 and €99 beside €49 with no label. If those are struck-through list prices, we can mirror the "launch price" framing. Confirm on their page first.
3. **Annual plan.** QRtake shows none. Dorak sells a year for the price of 7.5 months. Recommended: two months free on annual (pay for 10), because prepaid cash matters more than margin in year one.
4. **Per-location pricing for small chains.** The table stops at one location below Enterprise. Recommended: Pro price per location with a volume discount from the third branch, so a 5-branch chain does not have to go through a custom quote.

**How this compares with Dorak:** Dorak charges one flat price, about $28 a month with everything unlimited. Our Basic plan is cheaper than Dorak, our Pro is dearer, and our Free tier is something Dorak does not have. The Free tier is the main growth lever: it lets a venue try the product on a quiet day with no conversation at all.

## 2.5 Revenue streams

| Stream | When | Notes |
|---|---|---|
| Subscriptions (Basic, Pro) | Launch | Core revenue |
| Enterprise contracts | Month 4 onward | Chains, food courts; annual contracts, onboarding fee |
| WhatsApp / SMS alert add-on | After MVP | Pass-through message cost plus margin, sold as a pack of alerts. Solves the iPhone push gap for venues that want certainty |
| White-label and custom domain | Later | For chains that want their own brand on the guest page |
| Printed kit | Launch | Counter poster, table cards, door sticker. Sell at cost or bundle free with annual plans; it is a sales tool more than a revenue line |
| POS partner channel | Year 1-2 | Revenue share with POS vendors who bundle Hopsira |
| Sponsored waiting screen | Not before scale | Supplier promotions on the waiting page. Only with venue consent and only once the audience is large; risky for trust |

## 2.6 Unit economics (assumptions, to be replaced with real data)

| Item | Assumption |
|---|---|
| Blended revenue per paying venue | €25 / month (most on Basic, some on Pro) |
| Cost to serve a venue | Under €1 / month (hosting, realtime messaging, support tooling) |
| Gross margin | Above 90% before support salaries |
| Free to paid conversion | 15-25% of active free venues within 3 months |
| Monthly churn of paying venues | 3-4% (venue closures are common in this sector) |
| Customer lifetime at 3.5% churn | About 28 months, roughly €700 revenue per venue |
| Cost to acquire a paying venue | €40-80 in year one (field visits, printed kit, ads) |
| Payback | 2-3 months |

The numbers that matter most and are least certain are conversion and churn. The pilot is designed to measure both.

## 2.7 Key activities, resources and partners

- **Activities:** product development, on-site onboarding in the first districts, WhatsApp support, content for Instagram, POS integrations.
- **Resources:** the brand, the web app, a small field team, a library of ready-made counter materials.
- **Partners:** POS vendors, restaurant equipment dealers who currently sell pagers, mall and food-hall managers, a payment provider with recurring billing, an e-invoice integrator, a WhatsApp Business API provider.

## 2.8 Cost structure

- People: founders, one developer if not a founder, part-time field sales on commission.
- Infrastructure: hosting, database, realtime messaging, domain, monitoring. Low and nearly flat until thousands of venues.
- Messaging: only for the paid WhatsApp/SMS add-on, covered by its price.
- Marketing: printed kits, Instagram ads, video content.
- Compliance: company setup, accountant, KVKK documents, trademark filing.

## 2.9 What makes the model defensible

1. **Distribution:** every guest who scans sees the Hopsira name on the waiting page. Each venue is an advertisement to other venue owners who eat there.
2. **Integrations:** once we are wired into the common POS systems, switching away costs the venue effort.
3. **Data:** preparation times, peak hours and scan rates per venue, which become benchmarks no newcomer has.
4. **Brand and service:** local language, local support on WhatsApp, same-day setup.
