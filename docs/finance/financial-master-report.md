# Hopsira financial master report

**CFO audit, 16 December 2026.** Status: first full audit, for founder review. Nothing here changes an approved decision. Proposed changes are logged in [decision-log.md](decision-log.md) as proposals.

Files in this folder:

| File | What it is |
|---|---|
| `financial-master-report.md` | This report: steps 1–9 of the audit |
| [dashboard.md](dashboard.md) | The KPI dashboard: actuals (none yet) beside the plan |
| [decision-log.md](decision-log.md) | Financial decisions and pricing changes, approved and proposed |
| [sources-and-verification.md](sources-and-verification.md) | Every exchange rate, tax rate and competitor price, with its date and link |
| [hopsira-financial-model.xlsx](hopsira-financial-model.xlsx) | The model. Inputs are colour-coded by status; forecasts are live formulas |
| `model/build_model.py` | Rebuilds the spreadsheet and prints the numbers quoted here |

## How to read the numbers

- Money is in **Turkish lira (TL) excluding KDV** unless marked. USD is shown for reporting at the TCMB buying rate of **51.1883 TL per USD on 16.12.2026**. EUR is at **54.8850 TL**.
- **KDV is never revenue.** A Başlangıç venue pays 1,258.80 TL a month. Hopsira's revenue is 1,049 TL. The other 209.80 TL is owed to the tax office.
- Every input has one of five labels:

| Label | Meaning |
|---|---|
| **CONFIRMED** | I read it on a primary source, or it is a founder decision |
| **SECONDARY** | Reported by a reliable secondary source; not read on the primary page |
| **ESTIMATE** | A published vendor price applied to usage I assumed |
| **ASSUMPTION** | A planning figure with no data behind it yet |
| **PLACEHOLDER** | A number only the founders can give. I put a value in so the model runs, and it must be replaced |

- **No actual figures exist yet.** Hopsira has no paying venues, no bank balance I can see and no expense records in the repository. Every result below is a plan, not a measurement.

---

## Step 1. Business financial overview

### What Hopsira sells (from the approved spec)

| Product | Status | Who pays | Revenue type |
|---|---|---|---|
| **Çağrı** (order-ready calling) | Phase 0 landing page and live demo built. Phases 1–2 (about 6–9 weeks) still to build | Venue, monthly or annual | Recurring subscription |
| **Sadakat** (stamp card, web card, Apple Wallet) | Phase 4 | Included in Pro | Part of Pro |
| **Kasa** (POS with KDS, connected to the venue's ÖKC) | Phase 5. **Gated** on a signed ÖKC vendor partnership and the müşavir's opinion | Venue, per branch | Recurring subscription |
| Kurumsal (chains) | No price yet | Chains | Recurring, by quote |
| Add-ons: SMS/WhatsApp packs, printed kit, white-label | Phase 7 or later | Venue | Usage or one-time |

Hopsira **never handles guest payments** (decision D3). Its only cash in is its own subscription fees.

### Where the business stands today

| Item | Value | Status |
|---|---|---|
| Paying venues | 0 | CONFIRMED |
| MRR / revenue to date | 0 TL | CONFIRMED |
| Product sellable today | No. Çağrı needs phases 1–2 and the müşavir's written opinion on VUK 483 (question Q1) | CONFIRMED (STATUS.md) |
| Company formed | Not stated in the repo. The legal pages wait for a company name and MERSİS number | OPEN |
| Cash available | Not provided | OPEN |
| Monthly spending today | Not provided. The only known ceiling is "up to €500 a month for paid services" (D8) | OPEN |
| Who builds the product | Not decided (docs/06 #6). The roadmap assumes "one full-time developer working with Claude Code" | OPEN |
| Founder salaries | Not provided | OPEN |

### Earlier financial plans, and why they need replacing

`docs/05` was written in euro for the pager-only product. It assumed:

- €25 blended revenue per paying venue
- under €1 a month cost to serve
- 250 paying venues at month 12
- running costs covered by month 6, on €10–15k of bootstrap cash

Five things have changed since then:

1. **The product is bigger.** POS, loyalty and games add Apple accounts, ÖKC vendor fees, more support time and a longer build. The discovery report already flagged this (conflict C9).
2. **Prices are now in lira**, pegged to the euro and reviewed quarterly (D6).
3. **Sales start later.** The first paid month is realistically April 2027, not month 4 from today.
4. **"Under €1 to serve" left out the expensive parts.** Card fees alone are about 54 TL (≈ €1) per Başlangıç venue per month. Support time is a larger cost still.
5. **Running costs it left out:** the accountant, Bağ-Kur, the iyzico package and e-invoice credits.

---

## Step 2. Existing pricing audit

### The approved price list (D6, 16 December 2026)

| Plan | Lira / month + KDV | KDV-inclusive | Annual (pay 10 for 12) + KDV | USD / month (ex-KDV) | Limits (QRtake's) | Status |
|---|---|---|---|---|---|---|
| Ücretsiz | 0 | 0 | — | 0 | 1 branch, 50 orders/day, 1 device | Approved |
| Başlangıç | **1,049** | 1,258.80 | 10,490 | $20.49 | 250/day, 2 devices, TV board, branding, all games | Approved |
| Pro | **2,699** | 3,238.80 | 26,990 | $52.73 | 1,000/day, 10 devices, **Sadakat**, reports, priority support | Approved |
| Kurumsal | By quote | — | — | — | Multi-branch, SLA, API | Approved, no floor price |
| Kasa | 2,149 per branch on top of Pro | 2,578.80 | — | $41.98 | POS, KDS, ÖKC | **Proposal only** |

Conversion check: the spec converted at 55.0290 TL/€ (15.12.2026). At today's buying rate of 54.8850, the lira prices equal €19.11 and €49.18. The rounding rule holds.

### Findings

1. **The prices were copied, not built.** They are QRtake's euro prices converted to lira. QRtake sells self-serve in Europe with no field visits. Hopsira plans walk-in sales, done-for-you setup and WhatsApp support. Those cost money that QRtake's price does not have to cover. The prices still turn out to be **viable** (step 5), but for different reasons than the copy implies.
2. **The free plan may give away the core segment.** 50 orders a day is about 1,500 a month. Many small independent cafés and quiet counters may never pass it, and they are segment 1. Nobody has measured how many orders a target café rings up. Until that count exists, this is the **largest pricing risk**, larger than the level of the paid prices.
3. **The euro peg protects against the exchange rate, not against inflation.** Over the last 12 months EUR/TRY rose 9.51%, while consumer prices (TÜFE) rose 30.08%. A price that follows the euro loses about 16% a year in real lira terms (1.0951 ÷ 1.3008 = 0.842). Meanwhile Hopsira's lira costs (accountant, Bağ-Kur, salaries, travel) follow inflation. Within two years this squeezes the margin hard. In the forecast, fixed costs double while the average price rises only 28%.
4. **Pro is priced high against what it adds.** For a single-branch café, the main reason to upgrade is loyalty. Turkish loyalty tools sell for 299–1,290 TL a month. Mahalle Kart even supports Apple and Google Wallet on its free plan. Başlangıç plus a standalone loyalty tool costs about 1,350–2,340 TL, below Pro's 2,699. Pro also needs the venue to pay Apple $99 a year for the Wallet card.
5. **Pro + Kasa together is not competitive.** Pro plus Kasa costs 4,848 TL per branch. Adisyo Pro with its ÖKC integration costs about 2,715 (annual) to 3,145 TL (monthly). Hopsira would be 54–79% dearer than the best-known Turkish cloud POS.
6. **"+ KDV" pricing looks 20% dearer next to rivals that show a bare figure.** Most Turkish QR and loyalty tools do not say whether their price includes KDV. Adisyo is one of the few that states "+ KDV".
7. **There is no setup or onboarding fee anywhere.** For Çağrı that is a deliberate sales choice. For Kasa, a half day on site (menu import, ÖKC pairing, training) given away free to the first 50 venues costs about 200,000 TL of founder or staff time (50 × 4,000 TL).
8. **Kurumsal has no floor price,** so the first chain negotiation starts from zero.
9. **The annual plan is sound at Turkish interest rates** (see step 8).

---

## Step 3. Cost structure

All costs are monthly, in TL, excluding KDV, at December 2026 prices.

| Cost | Amount | Fixed / variable | Direct / indirect | Opex / capex | Status | Basis |
|---|---|---|---|---|---|---|
| Hosting (app servers, Postgres, Redis, storage) | €80 floor + €0.33 per active venue: ≈ 4,400 TL at pilot, ≈ 14,500 TL at 500 venues | Semi-variable | Direct (cost of revenue) | Opex | ESTIMATE | Hetzner prices read 16.12.2026. Hetzner raised prices twice in 2026 |
| Card fees (iyzico) | 4.29% of the **KDV-inclusive** charge + 0.25 TL | Variable | Direct | Opex | CONFIRMED (offer price) | This is 5.15% of net revenue, because the fee is charged on the KDV too |
| iyzico subscription package | 199 | Fixed | Direct | Opex | CONFIRMED | After the first 3 months |
| e-Arşiv / e-Fatura invoices | ≈ 4 per invoice + 150/month package | Variable + fixed | Direct | Opex | ESTIMATE | Paraşüt prices |
| Support time | 400 per hour (loaded) × minutes per venue | Variable (semi-fixed while founders do it) | Direct | Opex | ASSUMPTION | 1.5 × the 2026 minimum-wage employer cost |
| Accountant (SMMM) | 4,057 (4,868 incl. KDV) | Fixed | Indirect | Opex | CONFIRMED floor | 2026 legal minimum tariff, limited company, Istanbul. Market fees are higher |
| Tools: Sentry, UptimeRobot, GitHub (2 people) | $43 ≈ 2,201 | Fixed | Indirect | Opex | ESTIMATE | Vendor list prices |
| Google Workspace (2 users) | 142 | Fixed | Indirect | Opex | ESTIMATE | |
| Domains (.com + .com.tr) | 184 | Fixed | Indirect | Opex | ESTIMATE | Natro renewal prices |
| Hopsira's own Apple Developer account | 422 ($99 a year) | Fixed | Indirect | Opex | CONFIRMED | Venues pay their own |
| Other running costs (phone line, bank fees, travel, office) | **2,000** | Fixed | Indirect | Opex | **PLACEHOLDER** | Not provided |
| **Fixed running costs, total** | **≈ 9,355** (≈ $183) | | | | | Inside the €500 services ceiling (D8 = 27,443 TL) |
| Bağ-Kur, per founder insured | 11,808 | Fixed | Indirect | Opex (personal for partners) | CONFIRMED rate | 2 founders = 23,616 a month. **Count not provided** |
| Founder salaries | **Not provided** | Fixed | Indirect | Opex | OPEN | The model shows results before founder pay |
| Developer salary, if hired | **Not provided** | Fixed | Indirect | Opex (capitalisable as software development, SMMM to decide) | OPEN | |
| Marketing | 10,000 / 20,000 / 35,000 (per scenario) | Discretionary | Indirect | Opex | **PLACEHOLDER** | No budget given |
| Onboarding per new venue (printed kit + travel) | ≈ 400 | Variable | Acquisition | Opex | ASSUMPTION | Kit needs a print quote |
| Sales commission | 1 month of subscription per new paying venue | Variable | Acquisition | Opex | ASSUMPTION | From docs/05 |
| Kasa on-site go-live | ≈ 4,000 per branch | Variable | Acquisition | Opex | ASSUMPTION | |
| ÖKC vendor fee (Kasa) | **300 per branch** | Variable | Direct | Opex | **PLACEHOLDER** | Unknown; negotiated. Adisyo charges customers +565 for its ÖKC integration |
| One-off: company setup, trademark, lawyer (KVKK, Apple terms), müşavir opinion | ≈ 82,000 (€1,500) | One-time | Indirect | Opex | ASSUMPTION | docs/05 upper estimate; quotes pending |
| Test devices (low-end Android, iPhone) | **Not priced** | One-time | Indirect | **Capex** if above the VUK direct-expense limit | OPEN | |
| AI / LLM | 0 today | — | — | — | CONFIRMED | No AI feature in scope. A future menu translator on Claude Haiku 5.5 ($0.10 / $0.50 per million tokens) would cost a few lira a month in total |

**What this shows.** The software itself is cheap to run. The real costs are people (support, onboarding, sales), Bağ-Kur and card fees. Hosting is small. The €500 ceiling covers the tools with room to spare. It does **not** cover people, Bağ-Kur or marketing, and those decide break-even.

---

## Step 4. Cost per customer, by package

Monthly, TL, excluding KDV, monthly billing, December 2026 prices. "Known" means a published price. "Estimated" means a published price times assumed usage.

| Line | Başlangıç | Pro | Kasa add-on (proposal) | Ücretsiz | Known or estimated |
|---|---|---|---|---|---|
| Price | 1,049.00 | 2,699.00 | 2,149.00 | 0 | Known (approved) |
| KDV collected (not revenue) | 209.80 | 539.80 | 429.80 | 0 | Known |
| Card fee: 4.29% × KDV-incl. + 0.25 | 54.25 | 139.19 | 110.88 | 0 | Known rate |
| e-invoice | 4.00 | 4.00 | 4.00 | 0 | Estimated |
| Hosting share | 30.00 | 30.00 | 30.00 | 30.00 | Estimated (€264 ÷ 500 venues) |
| Support time | 133.33 (20 min) | 266.67 (40 min) | 600.00 (90 min) | 33.33 (5 min) | Estimated (minutes are assumptions) |
| ÖKC vendor fee | — | — | 300.00 | — | Placeholder |
| Apple Developer | 0 (venue pays Apple) | 0 (venue pays Apple $99/yr) | — | — | Known |
| **Direct cost to serve** | **221.59** | **439.86** | **1,044.88** | **63.33** | |

Notes:

- **Support time is the biggest line.** It is also the least certain. If the founders do support unpaid, the cash cost is lower, but the time is not free. When support is hired, this cost becomes real cash.
- **Every free venue costs about 63 TL a month,** plus about 400 TL to onboard. At the docs/05 mix of 2.6 free venues per paying venue, each paying venue carries about **165 TL** of free-plan cost.
- **Annual billing changes the card fee.** It is one charge a year instead of twelve. If annual plans are paid by bank transfer (EFT/havale), the 4.29% disappears entirely. Card instalments (taksit) would add cost and need a quote.

---

## Step 5. Gross and contribution margin by package

Customer acquisition cost (CAC) comes from the realistic forecast: marketing, plus onboarding of every new free venue, plus commission, divided by new paying venues.

- Year 1: **7,577 TL ($148)**
- Year 2: **3,985 TL**

Year 1 is high because of pilots and the ramp-up. LTV below is gross profit times the expected lifetime (1 ÷ monthly churn). It is undiscounted.

| Metric | Başlangıç | Pro | Pro + Kasa (per branch) | Formula |
|---|---|---|---|---|
| Monthly revenue | 1,049 | 2,699 | 4,848 | price |
| Annual revenue (monthly billing) | 12,588 | 32,388 | 58,176 | × 12 |
| Annual revenue (prepaid 10 for 12) | 10,490 | 26,990 | — | × 10 |
| Direct cost | 222 | 440 | 1,485 | step 4 |
| **Gross profit / month** | **827** | **2,259** | **3,363** | revenue − direct |
| **Gross margin** | **78.9%** | **83.7%** | **69.4%** | GP ÷ revenue |
| Free-plan subsidy carried | 165 | 165 | 165 | 2.6 × 63.33 |
| **Contribution / month** | **663** | **2,094** | **3,198** | GP − subsidy |
| Contribution margin | 63.2% | 77.6% | 66.0% | |
| Monthly churn (assumption) | 3.5% | 3.5% | 2.0% | docs/05, spec/02 |
| Lifetime | 28.6 months | 28.6 months | 50 months | 1 ÷ churn |
| LTV (contribution × lifetime) | 18,940 | 59,830 | 159,900 | |
| CAC (year 1, blended) | 7,577 | 7,577 | 11,577 (+4,000 go-live) | forecast |
| **LTV ÷ CAC** | **2.5** | **7.9** | **13.8** | target ≥ 3 |
| **Payback** (CAC ÷ contribution) | **11.4 months** | **3.6 months** | **3.6 months** | target ≤ 12 |
| Verdict | Reasonable, but thin in year 1 | Highly profitable, hard to sell to a single café | Profitable on paper; uncompetitive price | |

Three things matter most in this table:

1. **Başlangıç is the volume plan, and its year-1 economics are only just acceptable.** LTV/CAC is 2.5 and payback is 11.4 months. Each rise in churn hurts it most. At year-2 CAC (3,985) it improves to LTV/CAC 4.8 and payback 6 months. The lever is **acquisition cost, not price.** Above all, stop paying to onboard free venues that never convert.
2. **The blended gross margin in the forecast is lower than these per-plan numbers.** It reaches 66% at month 24, not 80%. The forecast carries the hosting floor and the support and hosting of every free venue in cost of revenue. That is the honest number to show an investor.
3. **Kasa's margin depends on two unknowns:** the ÖKC vendor fee and support minutes. At 600 TL of support and a 300 TL placeholder fee, the Kasa add-on alone runs at a 51% margin.

---

## Step 6. Pricing evaluation for the Turkish market

Competitor prices were read on the vendors' own pages on 16.12.2026. Full tables and links are in [sources-and-verification.md](sources-and-verification.md). Conversions use today's TCMB rates. The Jordanian dinar is pegged at about $1.41, so 1 JOD ≈ 72.2 TL.

### Comparison with alternatives

| Alternative | Price | Against Başlangıç (1,049) | Against Pro (2,699) |
|---|---|---|---|
| Physical pager set, 10 discs (Syscall, PosKasa) | 24,242 TL incl. KDV, one-off, about 20,200 ex-KDV. Lost discs about $100+ each | 1.6 years of Başlangıç = one set | 7.5 months of Pro = one set |
| QRtake Basic / Pro | €19 / €49 (struck through from €29 / €99) = 1,043 / 2,689 TL | Same | Same |
| Dorak (Jordan), one plan, unlimited | 20 JOD/month ≈ 1,444 TL; 150 JOD/year ≈ 902 TL/month | Cheaper than Dorak monthly, dearer than Dorak annual | 1.9× Dorak |
| Turkish QR menu suites | QRİşletme 299–799; VOKO 499 (4,999/yr); SELF'S 417–583/month equivalent; FineDine 900 / 2,025 / 3,525 | 2–3.5× the cheap suites | Between FineDine Büyüme and Premium |
| Turkish loyalty tools | Loyaltix 299; Mahalle Kart 0 / 490 (Wallet on free plan); Sadakio 1,290 | — | Başlangıç + Sadakio = 2,339 < Pro |
| Adisyo cloud POS (annual / monthly, + KDV) | Lite 1,042 / 1,250; Standart 1,542 / 1,850; Pro 2,150 / 2,580; ÖKC integration +565 | — | Pro + Kasa 4,848 vs Adisyo Pro + ÖKC 2,715–3,145 |

### Verdict by plan

| Plan | Verdict | Why |
|---|---|---|
| Ücretsiz | **Too generous, untested** | 50 orders/day may cover most small cafés. It costs ≈ 63 TL/month plus ≈ 400 TL onboarding per venue. It is a valid growth lever only if onboarding is self-serve |
| Başlangıç 1,049 | **Reasonable** | At QRtake's level, below Dorak monthly, half a pager set a year. Dearer than QR menus, but it is a different job. Keep |
| Pro 2,699 | **Profitable but hard to scale** | Excellent unit economics. The gap to Başlangıç (+1,650) buys mainly loyalty, which the market sells for 300–1,300 |
| Kasa + Pro 4,848 | **Too high** | 54–79% above Adisyo Pro with ÖKC. A POS is a crowded, price-anchored category with one-time-licence rivals (SambaPOS $339) |
| Kurumsal | **Undefined** | Needs a floor |

### Three scenarios per package

TL per month + KDV. Gross profit uses step-4 costs.

**Başlangıç**

| Scenario | Price | GP / month | Pros | Cons |
|---|---|---|---|---|
| Conservative | 849 | 637 | Closer to Dorak annual and Adisyo Lite annual; easier yes for a small café | LTV/CAC falls to ~1.8 in year 1. Cheapens the brand. Hard to raise later |
| **Recommended** | **1,049 (keep), shown also as 1,258.80 KDV dahil, indexed** | 827 | Matches QRtake; below Dorak monthly; clear pager-replacement maths | Year 1 payback ~11 months until CAC falls |
| Premium | 1,249 | 1,017 | Still below Dorak monthly; +23% GP | Bigger gap to cheap QR suites; slower conversion from free |

**Pro**

| Scenario | Price | GP / month | Pros | Cons |
|---|---|---|---|---|
| Conservative | 1,999 | 1,595 | Near FineDine Büyüme; easier upgrade | Gives away the most valuable plan |
| **Recommended** | **2,199 for launch, keep 2,699 as the list price to test against** | 1,785 | Pro = 2.1× Başlangıç. Close to "Başlangıç + a Turkish loyalty tool", so the bundle wins. More Pro upgrades lift ARPU | 21% less GP per Pro venue. Needs proof that conversion to Pro rises |
| Premium | 2,699 (approved) | 2,259 | Highest margin; QRtake parity | Weak against loyalty-tool pricing; Apple's $99/yr is extra friction |

This is a proposal against an approved price. It is logged in the decision log and should be tested with pilots, not applied blindly. If pilots show venues accept 2,699, keep it.

**Kasa** (per branch)

| Scenario | Price | GP / month | Pros | Cons |
|---|---|---|---|---|
| Conservative | Add-on 1,490 on top of Başlangıç (total 2,539) | ≈ 1,340 (incl. Başlangıç) | At Adisyo Pro + ÖKC level | Kasa support load at a low price; margin thin if the ÖKC fee is high |
| **Recommended** | **"Kasa paketi" 3,490 all-in** (Pro features + ÖKC integration), + **one-time setup 4,990** | ≈ 2,110 | Clear single price ~10–30% above Adisyo, justified by Çağrı + loyalty built in. The setup fee covers the half day on site | Must ship with the integration working; setup fee is a hurdle (waive for annual) |
| Premium | 3,990 all-in + setup 4,990 | ≈ 2,580 | Higher margin per branch | 27–47% above Adisyo; slow sales |

**Ücretsiz**

| Scenario | Shape | Pros | Cons |
|---|---|---|---|
| Conservative (approved) | 50 orders/day forever | Strongest viral loop | Risk that the target café never pays |
| **Recommended** | **30 orders/day forever**, Hopsira branding, no TV board, self-serve setup only (no visit, kit by PDF). Plus a 30-day full Başlangıç trial for every new venue | Keeps the door open; makes the paid plan the default for real cafés; removes ≈ 400 TL onboarding per free venue | Fewer free sign-ups. Needs the district order count to set the exact cap |
| Premium | No free plan; 30-day trial only | Every venue is a paying lead | Loses the growth loop and the "try it tomorrow" pitch |

**Kurumsal floor:** Pro price × branches, minus 10% from 3 branches and 15% from 10 branches. Annual contract. Onboarding fee by quote. No chain below 3 branches.

---

## Step 7. Break-even analysis

Inputs use the realistic plan mix (80% Başlangıç / 20% Pro):

| Line | TL / month |
|---|---|
| Blended ARPU | 1,379.00 |
| − card fee | 71.24 |
| − support (24 min) | 160.00 |
| − hosting share + invoice | 34.00 |
| − free-plan subsidy (2.6 free venues × 63.33) | 164.67 |
| **= Contribution per paying venue** | **949.09** |

Formula: **break-even venues = fixed monthly costs ÷ 949.09.**

| What must be covered | Fixed costs / month | **Paying venues needed** | Status of the inputs |
|---|---|---|---|
| A. Running costs only (tools, accountant, other, hosting floor) | 9,355 + 4,391 = 13,746 | **15** | Mostly confirmed; "other" is a placeholder |
| B. A + Bağ-Kur for 2 founders | 37,362 | **40** | Founder count is a placeholder |
| C. B + marketing 20,000 | 57,362 | **61** | Marketing is a placeholder |
| D. C + one hire costing 100,000 a month in total | 157,362 | **166** | **Salary is a placeholder**; replace it |
| Each extra 10,000 TL of fixed cost | 10,000 | **+10.5** | |
| Founder pay | not provided | ÷ 949 | Tell me the figure |

**Revenue targets are not profit targets.** These are the paying venues needed for a given MRR, at today's prices and exchange rate:

| MRR target | TL / month | Paying venues | Is the business profitable there? |
|---|---|---|---|
| $5,000 | 255,942 | **186** | Yes on case C (needs 61); case D needs 166, so just profitable |
| $10,000 | 511,883 | **371** | Yes on case D, with room for about 2 more hires |
| $25,000 | 1,279,708 | **928** | Yes; profit depends on the team size by then |
| $50,000 | 2,559,415 | **1,856** | Yes |

In USD, the targets drift further away each month unless prices are indexed. The model assumes USD/TRY keeps rising 20% a year while euro-pegged prices rise about 9.5%. On that assumption the USD value of a fixed number of venues falls about 9% a year.

**When is break-even reached?** These dates are from the forecast. They include Bağ-Kur and placeholder marketing, but no founder pay.

| Scenario | Monthly EBITDA turns positive | Lowest cumulative cash (the money needed) | Cumulative cash back to zero |
|---|---|---|---|
| Conservative | April 2029 | **−1.64 M TL** in March 2029 (≈ $32k at today's rate) | Not within 36 months |
| Realistic | May 2028 | **−1.40 M TL** in April 2028 (≈ $27k) | January 2029 |
| Optimistic | January 2028 | **−1.46 M TL** in December 2027 (≈ $28k) | June 2028 |

Without Bağ-Kur (founders insured elsewhere): realistic trough −0.97 M TL, conservative −0.89 M TL. **The bootstrap figure in docs/05 (€10–15k ≈ 0.55–0.82 M TL) is too low** for every scenario once Bağ-Kur, onboarding and support time are counted. It is too low even before any salary.

---

## Step 8. Recommendations

Each is tested against one question: **does it make Hopsira more profitable and sustainable as it grows?**

### Pricing

1. **Change the quarterly review rule from "euro × TCMB rate" to "the higher of the EUR/TRY change and the TÜFE change"**, written into the terms. The euro peg loses about 16% a year in real terms. Lira costs follow TÜFE. This is the single largest long-run profit lever. If TÜFE stays near 30%, by month 24 it gives about 35% more revenue per venue than the euro rule. That is before any extra churn the higher prices cause. *Proposal; D6 is approved as euro-pegged.*
2. **Keep Başlangıç at 1,049 TL.** Show both prices: "1.049 TL + KDV (1.258,80 TL KDV dahil)".
3. **Launch Pro at 2,199 and test against 2,699** with the first pilots before printing the price page. *Proposal.*
4. **Replace "Kasa 2,149 on top of Pro" with an all-in Kasa paketi at about 3,490 TL per branch, plus a 4,990 TL setup fee** waived on annual plans. Do not promise "no setup fee for the first 50 venues". *Proposal; Kasa price was never approved.*
5. **Set the Kurumsal floor:** Pro × branches, −10% from 3 and −15% from 10 branches, annual contract.

### Packages and limits

6. **Measure before deciding the free cap.** Count daily orders in 20 target venues in the launch district. Then set the free cap below the median, likely 20–30 a day. Recommended until the data exists: 30 a day, self-serve only, with a 30-day full trial.
7. **Do not onboard free venues on site.** Visits, printed kits and commission go only to venues on a paid plan or trial-to-paid track. This one rule cuts year-1 acquisition cost by about half. Onboarding of free venues is the largest acquisition line: 394k TL in the realistic year 1.
8. **Keep Apple Wallet as a Pro option, not a promise.** Lead with the web card. The $99 a year and the D-U-N-S number are friction the venue pays.

### Billing

9. **Keep the annual plan at "pay 10 for 12".** At the 36% policy rate, the time value of money alone is worth about 1.5 months. Measured against monthly prices indexed to the euro, annual is only a **7.5%** real discount. Against TÜFE-indexed monthly prices it is about 13%. It is fair, and the cash up front reduces the funding need.
10. **Take annual payments by bank transfer (EFT/havale)** with an e-Arşiv invoice. This saves about 5.15% of revenue in card fees. Use cards for monthly plans only.
11. **Ask PayTR and iyzico for written subscription quotes** before choosing. iyzico's published offer is 4.29% + 0.25 TL plus a 199 TL monthly package. PayTR advertises 2.19% with longer settlement. Avoid Param for now: TCMB restricted some of its services in April 2026. Stripe does not serve Türkiye-based merchants.
12. **Bill in TL with KDV on top, with a quarterly price clause.** Have the müşavir confirm the clause wording (already on the accountant question list).

### Cost management

13. **Hold paid services under the €500 ceiling.** Today's estimate is about 9,400 TL of tools plus about 4,400 TL of hosting, which is half the ceiling. Re-check Hetzner prices before committing; they rose twice in 2026.
14. **Track support minutes per venue from the first pilot.** It is the biggest unknown in cost to serve.
15. **Settle the Bağ-Kur and company-type question with the müşavir now.** Ask whether a şahıs şirketi with the young-entrepreneur exemption (GVK 20/A, up to 400,000 TL profit tax-free in 2026, if a founder is under 29) beats a limited company in the loss-making years.
16. **Get the ÖKC vendor's fee in writing before pricing Kasa.**

---

## Step 9. The financial master report

### 9.1 Current position

| | Value |
|---|---|
| Revenue, MRR, paying venues | 0 |
| Cash | **Not provided** |
| Monthly spend | **Not provided**. Estimated fixed running costs once trading: about 9,355 TL + hosting about 4,400 TL; + 23,616 TL Bağ-Kur if two founders are insured |
| Committed one-offs | Not provided. Estimated about 82,000 TL (company, trademark, lawyer, müşavir) |
| Gate to first revenue | Müşavir's written opinion on Q1, plus phases 1–2 of the build |

### 9.2 Package analysis

The approved prices can make money.

- **Başlangıç** is the right level.
- **Pro** is very profitable but likely too high for a single café.
- **Kasa + Pro** is priced out of the POS market.
- **The free plan** is the biggest risk to revenue. Its onboarding cost is the biggest risk to cash.

### 9.3 Cost breakdown

Year 1 (Jan–Dec 2027), realistic scenario, TL ex-KDV:

| Line | Year 1 | Share of total cost |
|---|---|---|
| Onboarding of new venues (kits, travel) | 393,620 | 24% |
| Bağ-Kur (2 founders) | 320,513 | 20% |
| Marketing (placeholder) | 230,990 | 14% |
| Support time | 166,243 | 10% |
| Sales commission | 149,334 | 9% |
| Fixed running costs | 126,965 | 8% |
| Hosting | 112,287 | 7% |
| One-off setup | 82,328 | 5% |
| Card fees | 22,749 | 1% |
| e-invoices | 1,474 | 0% |
| **Total** | **1,606,503** | |

### 9.4 Profitability per package

See step 5.

| Plan | Gross margin | Contribution margin | LTV/CAC (year 1) | Payback |
|---|---|---|---|---|
| Başlangıç | 78.9% | 63.2% | 2.5 | 11.4 months |
| Pro | 83.7% | 77.6% | 7.9 | 3.6 months |
| Pro + Kasa | 69.4% | — | 13.8 | — (on placeholder ÖKC fee) |

### 9.5 Recommended pricing

| Plan | Approved | Recommended | Change |
|---|---|---|---|
| Ücretsiz | 50/day | 30/day, self-serve, + 30-day full trial | Proposal |
| Başlangıç | 1,049 | 1,049 + TÜFE/EUR indexation, KDV-inclusive shown too | Keep |
| Pro | 2,699 | 2,199 at launch, test against 2,699 | Proposal |
| Kasa | 2,149 + Pro (proposal) | 3,490 all-in + 4,990 setup | Proposal |
| Kurumsal | By quote | Floor: Pro × branches, −10% / −15% | Proposal |
| Annual | 10 for 12 | Keep; EFT for annual | Keep |
| Launch offer | None | "Kurucu Mekan": Pro for 12 months at 19,990 TL + KDV prepaid, first 100 venues (§9.7a) | Proposal P-09 |

### 9.6 Break-even

See step 7.

| Case | Paying venues needed |
|---|---|
| Running costs | 15 |
| + Bağ-Kur | 40 |
| + marketing | 61 |
| + one hire at 100k TL/month total (placeholder) | 166 |

Expected dates: realistic, May 2028; optimistic, January 2028; conservative, April 2029.

### 9.7 Forecast

Monthly simulation, January 2027 to December 2029. Spreadsheet sheets "Forecast …".

**Assumptions (all ASSUMPTION unless marked):**

- New active venues start in March 2027 and ramp to 60 / 150 / 300 a month (docs/05 targets).
- Free-to-paid conversion is 3% / 5% / 7% of free venues a month. The founders' docs/02 assumed 5–9%.
- First paid month is May / April / April 2027, because pilots are free for 60 days.
- Paid churn is 4.5% / 3.5% / 3.0% a month. Free venues go inactive at 6% / 5% / 4%.
- Plan mix is 85/15, 80/20, 75/25 Başlangıç/Pro.
- Prices rise 2.3% a quarter, following the approved euro rule. Costs rise with TÜFE at 2.21% a month.
- Bağ-Kur for 2 founders. No founder pay. Marketing is a placeholder.
- **Kasa and Kurumsal revenue are excluded:** Kasa is gated on an ÖKC partner, and Kurumsal has no price.
- Corporate tax is 25% once cumulative profit is positive.

**12-month view, realistic (Jan–Dec 2027):**

| Month | New active venues | New paying | Paying venues (end) | MRR (TL) | MRR (USD) | Gross profit | Opex | EBITDA | Cumulative cash |
|---|---|---|---|---|---|---|---|---|---|
| Jan | 0 | 0 | 0 | 0 | 0 | −4,391 | 115,300 | −119,690 | −119,690 |
| Feb | 0 | 0 | 0 | 0 | 0 | −4,424 | 33,700 | −38,124 | −157,815 |
| Mar | 15 | 0 | 0 | 0 | 0 | −5,256 | 61,607 | −66,863 | −224,678 |
| Apr | 30 | 0.8 | 0.8 | 1,058 | 20 | −5,988 | 70,433 | −76,421 | −301,099 |
| May | 45 | 2.2 | 2.9 | 4,089 | 75 | −5,853 | 80,525 | −86,378 | −387,477 |
| Jun | 60 | 4.2 | 7.0 | 9,882 | 179 | −4,202 | 91,797 | −95,999 | −483,476 |
| Jul | 75 | 6.8 | 13.5 | 19,550 | 349 | −75 | 104,394 | −104,469 | −587,945 |
| Aug | 90 | 9.9 | 22.9 | 33,092 | 581 | 6,436 | 117,909 | −111,473 | −699,418 |
| Sep | 105 | 13.4 | 35.5 | 51,232 | 886 | 15,926 | 132,419 | −116,493 | −815,912 |
| Oct | 120 | 17.3 | 51.5 | 76,095 | 1,297 | 30,319 | 148,444 | −118,124 | −934,036 |
| Nov | 135 | 21.6 | 71.3 | 105,257 | 1,767 | 47,231 | 164,933 | −117,702 | −1,051,738 |
| Dec | 150 | 26.2 | 95.0 | 140,181 | 2,317 | 67,961 | 182,288 | −114,327 | −1,166,065 |

Monthly figures are rounded from `model/model-output.json`, which the script regenerates. Venues are fractional because the model works with averages.

**Year 1 totals, realistic:**

| Revenue | Cost of revenue | Gross profit | Opex | EBITDA = net (no tax on a loss) |
|---|---|---|---|---|
| 440,437 TL ($8,604 at today's rate) | 302,752 | 137,685 (31%) | 1,303,749 | **−1,166,065 TL** |

**3, 6, 12, 24 and 36 months:**

| Scenario | Month | Paying venues | MRR (TL) | MRR (USD) | ARR (TL) | EBITDA / month | Cumulative cash |
|---|---|---|---|---|---|---|---|
| Conservative | 3 (Mar 2027) | 0 | 0 | 0 | 0 | −41,729 | −199,544 |
| | 6 | 1.5 | 2,025 | 37 | 24,303 | −66,014 | −383,307 |
| | 12 | 23 | 31,446 | 520 | 377,357 | −89,878 | −868,751 |
| | 24 | 132 | 201,119 | 2,771 | 2,413,427 | −27,173 | −1,611,258 |
| | 36 | 242 | 403,625 | 4,635 | 4,843,496 | +55,063 | −1,356,190 |
| Realistic | 3 | 0 | 0 | 0 | 0 | −66,863 | −224,678 |
| | 6 | 7 | 9,882 | 179 | 118,581 | −95,999 | −483,476 |
| | 12 | 95 | 140,181 | 2,317 | 1,682,172 | −114,327 | −1,166,065 |
| | 24 | 557 | 901,164 | 12,415 | 10,813,966 | +304,581 | −150,161 |
| | 36 | 1,038 | 1,838,698 | 21,112 | 22,064,382 | +842,693 | +5,376,342 |
| Optimistic | 3 | 0 | 0 | 0 | 0 | −105,265 | −312,688 |
| | 6 | 36 | 54,208 | 982 | 650,493 | −153,668 | −734,748 |
| | 12 | 340 | 531,237 | 8,782 | 6,374,841 | −38,345 | −1,457,538 |
| | 24 | 1,656 | 2,837,331 | 39,090 | 34,047,974 | +1,406,287 | +5,023,794 |
| | 36 | 2,967 | 5,567,923 | 63,932 | 66,815,082 | +3,114,620 | +26,385,781 |

**USD MRR milestones:**

| Scenario | $5k | $10k | $25k | $50k |
|---|---|---|---|---|
| Conservative | after Dec 2029 | — | — | — |
| Realistic | April 2028 | October 2028 | after 2029 | — |
| Optimistic | October 2027 | January 2028 | July 2028 | May 2029 |

**Compared with docs/05:** the realistic case has 95 paying venues at month 12. docs/05 had 250. The gap comes from three things: sales start about 3 months later, conversion is set below the founders' assumption, and free venues go inactive. Taking docs/05's 250 as "realistic" would overstate month-12 MRR by about 2.6×.

### 9.7a Founding offer (P-09) in the forecast

*Added 17 December 2026. Proposal only, not approved. Sheet "Founding offer" in the spreadsheet; inputs `fo_*` on the Inputs sheet.*

**What was modelled.** Each month, a share (`fo_take`, 50%) of new paying venues takes Pro for 12 months at **19,990 TL + KDV**, prepaid by bank transfer, until 100 have been sold. The other venues buy monthly as before (80% Başlangıç / 20% Pro).
- 5% are refunded under the 30-day guarantee.
- Each founding venue costs an 800 TL setup visit on top of the kit. Commission is one month of the offer (1,666 TL).
- There is no card fee, and support is at the Pro rate (40 min a month).
- After 12 months, 65% renew onto normal Pro annual (2,699 × 10, indexed). The rest leave.
- No extra conversion is credited in the base run.

**Results** (TRY, excluding KDV; "cash" is cumulative net profit plus prepaid cash not yet earned, before KDV timing):

| | Conservative: now | Conservative: offer | Realistic: now | Realistic: offer | Optimistic: now | Optimistic: offer |
|---|---|---|---|---|---|---|
| Revenue, 2027 | 97,637 | 109,000 | 440,437 | 472,018 | 1,803,358 | 1,868,390 |
| EBITDA, 2027 | −868,751 | −875,583 | −1,166,065 | −1,202,510 | −1,457,538 | −1,518,703 |
| EBITDA, 2028 | −742,506 | −700,897 | 1,015,904 | 1,242,561 | 8,155,929 | 8,515,080 |
| Monthly revenue, Dec 2028 | 201,119 | 236,951 | 901,164 | 955,465 | 2,837,331 | 2,891,006 |
| **Lowest cumulative cash** | **−1,643,755** (Mar 2029) | **−859,602** (Jun 2028) | **−1,404,847** (Apr 2028) | **−549,156** (Oct 2027) | **−1,457,538** (Dec 2027) | **−506,474** (Feb 2028) |
| Cumulative cash, Dec 2029 | −1,356,190 | 160,041 | 5,376,342 | 6,649,475 | 26,385,781 | 27,809,066 |
| First month EBITDA positive | Apr 2029 | Feb 2029 | May 2028 | May 2028 | Jan 2028 | Jan 2028 |

**What this means**
- **The offer's main effect is on cash: it roughly halves the funding need.** The realistic low point moves from −1.40 M TL to −0.55 M TL. About 1.9 M TL arrives up front from 95 kept founding venues. This is customers' money paid in advance for service still to be delivered, not profit. Refunds and the service obligation stay with Hopsira.
- **Profit is slightly lower in 2027 and higher from 2028.** In the realistic case, 2027 EBITDA is about 36k TL lower, because of the setup visits and the higher commission. 2028 EBITDA is about 227k TL higher, from Pro-level revenue with no card fee and no churn in the first year.
- **It does not bring the first profitable month forward on its own**, except in the conservative case. It does if it lifts conversion: with 25% more free-to-paid conversion while the offer is open, the realistic case has 117 paying venues in December 2027, a low point of −475k TL, and EBITDA positive from March 2028.

**Sensitivity, realistic case.** Each cell shows the lowest cash / cumulative cash in Dec 2029 / the first EBITDA-positive month:

| Take-up | 50% renew | 65% renew | 80% renew |
|---|---|---|---|
| 30% | −757k / 6.10 M / May 2028 | −757k / 6.56 M / May 2028 | −757k / 7.06 M / May 2028 |
| 50% | −549k / 6.11 M / May 2028 | −549k / 6.65 M / May 2028 | −549k / 7.26 M / May 2028 |
| 70% | −630k / 6.21 M / Apr 2028 | −609k / 6.84 M / Apr 2028 | −588k / 7.57 M / Apr 2028 |

At 70% take-up the 100 places fill sooner, so the low point comes later (June 2028), after the offer closes. Even the weakest cell cuts the funding need by about 650k TL. Renewal mostly changes the long-run cash, not the low point.

**Not modelled:** the 1,490 TL setup fee on monthly plans (P-10), KDV timing on the prepayments, and interest on cash held in advance.

### 9.8 Risks

| Risk | Financial impact | Practical response |
|---|---|---|
| **Underpricing through the euro peg** | Real price falls ~16% a year while lira costs follow 30% inflation. Fixed costs double in 36 months; ARPU rises 28% | Index to max(EUR, TÜFE), quarterly, in the terms |
| **Free plan too generous** | Target cafés never pay; MRR at month 12 falls by roughly the share of venues under the cap | District order count; cap 30/day; 30-day trial |
| **High CAC from field onboarding** | Year-1 CAC 7,577 TL; Başlangıç payback 11 months | No visits for free venues; WhatsApp and video onboarding; kit as PDF |
| **Churn** (venue closures are common) | At 6% churn instead of 3.5%, Başlangıç LTV falls from 18,940 to 11,050 TL; LTV/CAC 1.5 | Annual plans, loyalty and the TV board as switching costs; churn tracked monthly |
| **Card fees** | 5.15% of revenue + 0.25 TL per charge; ~23k TL in realistic year 1, about 5% of revenue at any scale | EFT for annual, PayTR quote, negotiate at volume |
| **Currency** | USD-priced tools (Sentry, Apple, Hetzner in EUR) rise with the rate; USD reporting shrinks | Small share of cost today; review quarterly; keep USD spend under 15% of cost |
| **Turkish inflation** | Salaries, accountant, Bağ-Kur and travel rise ~30% a year | Price indexation; annual prepayment; keep the fixed base small |
| **Tax obligations** | KDV payable monthly on collected fees; reverse-charge KDV on foreign services (2 No.lu beyanname, deductible); possible 20% withholding on some foreign software payments; e-Defter from day one for a new balance-sheet company | Müşavir from the start; separate KDV in the books; never treat KDV as cash to spend |
| **VUK 483 opinion goes against Çağrı** | Supplier fine about 200,000 TL per finding (2024 base; 2026 figure unchecked), capped at 20 M TL a year. Could block sales | Already gating sales on the müşavir's written opinion |
| **Third-party dependency** | ÖKC vendor fees unknown (Kasa margin); Apple rules; iyzico/PayTR terms; Hetzner price rises | Written quotes before launch; adapter design already in the spec |
| **Insufficient cash reserves** | Realistic trough −1.40 M TL before founder pay; about −0.55 M TL with the founding offer (§9.7a) | Raise or reserve at least the trough + 6 months of fixed costs before scaling marketing; slow field onboarding if cash < 6 months of burn |
| **Uncontrolled AI/API cost** | None today: no AI features | If added: batch API, per-venue caps, cache translations |
| **Refunds and chargebacks** | Not modelled; small at this ticket size | Clear cancellation terms; monthly plans refunded pro rata only if the terms say so |

### 9.9 Action plan

| # | Action | Owner | When |
|---|---|---|---|
| 1 | Answer the founder questions below so placeholders become real numbers | Founders | This week |
| 2 | Müşavir: Q1 (VUK 483), company type, Bağ-Kur, e-Fatura/e-Arşiv, annual-plan revenue recognition, price-index clause, withholding on foreign services | Founders + müşavir | Before Phase 2 sales |
| 3 | Count orders per day in 20 venues in the launch district; set the free cap | Founders | Before the price page goes public |
| 4 | Decide the indexation rule (proposal P-01) | Founders | Before the price page goes public |
| 5 | Decide the Pro launch price (P-03) and the free-plan shape (P-02) | Founders | Before pilots convert |
| 6 | Written quotes: PayTR and iyzico subscription, e-invoice provider with API, printed kit | Founders | Before Phase 8 billing; kit before pilots |
| 7 | ÖKC vendor: integration fee and terms in writing; then set the Kasa paketi price (P-04) | Founders | Before Phase 5 |
| 8 | Start recording actual expenses monthly (date, vendor, amount, KDV, category); I update the dashboard | Founders → CFO | From now |
| 9 | Track support minutes, onboarding cost and conversion from the first pilot | Product | Phase 2 pilot |
| 10 | Re-run this model with actuals after 3 months of selling | CFO | July 2027 |

---

## Questions only the founders can answer

1. **Cash:** how much cash is available for Hopsira today, and is any outside money planned?
2. **Monthly spending now:** what does Hopsira actually pay each month today (tools, hosting, phone, travel, anything else)? Even a rough list replaces the 2,000 TL placeholder.
3. **Company:** is the company formed yet? If so, is it a limited şirket or a şahıs şirketi, and since when? Who are the partners?
4. **Founders:** how many founders, and how many will pay Bağ-Kur through Hopsira? Is any founder under 29 (for the young-entrepreneur exemption)? Do founders draw a salary, and from when?
5. **Builder:** who builds the product: a founder, a hired developer, or an agency? If hired, at what gross monthly salary or fee?
6. **Marketing budget:** what can be spent a month on ads, printed kits and events in 2027?
7. **Sales:** will there be paid field sales staff or commission agents? On what terms?
8. **Pilots:** in which city and district, and how many venues will a founder visit in person?
9. **Pricing decisions:** do you accept proposals P-01 (index to the higher of EUR and TÜFE), P-02 (free cap 30/day + 30-day trial), P-03 (Pro 2,199 at launch) and P-04 (Kasa paketi 3,490 + setup)?

## Matters for a licensed SMMM

These are already partly on `docs/handoffs/accountant-questions.html`:

- Company type and Bağ-Kur treatment in loss years.
- GVK 20/A eligibility.
- e-Fatura / e-Arşiv / e-Defter from day one.
- Revenue recognition for annual prepaid plans: deferred over 12 months; the invoice is issued at payment.
- The price-index clause.
- Reverse-charge KDV and possible stopaj on Apple, Hetzner and other foreign services.
- The domestic minimum corporate tax (10%) and any first-years exemption.
- Whether onboarding of Kasa and software development can be capitalised.
- The VUK 483 opinion for Çağrı, and the current amount of the VUK mük. 355/12 fine.
