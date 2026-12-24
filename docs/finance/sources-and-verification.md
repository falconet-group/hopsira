# Sources and verification

All figures were read on **16 December 2026** unless another date is given.

The "Read" column says how each figure was checked:

| Value | Meaning |
|---|---|
| **P** | Read on the primary or official page |
| **S** | Reported by a secondary source only |
| **E** | Estimate |

**SMMM** = must be confirmed by a licensed mali müşavir before we rely on it.

## 1. Exchange rates and macro

| Item | Figure | Date | Source | Read | SMMM |
|---|---|---|---|---|---|
| USD/TRY | Buying 51.1883 / Selling 51.2805 | 16.12.2026 | https://www.tcmb.gov.tr/kurlar/today.xml | P | no |
| EUR/TRY | Buying 54.8850 / Selling 54.9839 | 16.12.2026 | same | P | no |
| USD/TRY one year earlier | Buying 42.6317 / Selling 42.7085 | 16.12.2025 | https://www.tcmb.gov.tr/kurlar/202512/16122025.xml | P | no |
| EUR/TRY one year earlier | Buying 50.1185 / Selling 50.2088 | 16.12.2025 | same | P | no |
| 12-month change (Selling) | USD +20.07%, EUR +9.51% | — | Calculated | — | no |
| EUR rate used for the approved prices | 55.0290 (Selling) | 15.12.2026 | spec/02 §3 | P (repo) | no |
| TÜFE (CPI), annual | 30.08%; November monthly 1.11% | Nov 2026, published 03.12.2026 | https://www.sbb.gov.tr/2026-yili-kasim-ayi-tuketici-ve-uretici-fiyat-gelismeleri-aciklandi/ (TÜİK page did not render) | P (ministry) | no |
| TCMB policy rate | 36% (one-week repo) | Decision 10.12.2026 | https://www.tcmb.gov.tr/wps/wcm/connect/71c72987-12a2-4afb-8cf4-ab20db836951/DUY2026-53.pdf | P | no |

**Reporting rule:** TL amounts are converted to USD at the TCMB ForexBuying rate of the reporting date. The original TL amount is always kept. The model's forward rates are assumptions: last 12 months' trend continued, USD +1.53% and EUR +0.76% a month.

## 2. Turkish taxes and payroll

| Item | Figure | Source | Read | SMMM |
|---|---|---|---|---|
| KDV on B2B SaaS | 20% (CB Kararı 7346, in force 10.07.2023; KDVK md. 28) | PwC Türkiye and alomaliye summaries | S | yes |
| Reverse-charge KDV on foreign services (Hetzner, Apple, Google, Anthropic…) | 20% declared on the **2 No.lu KDV beyannamesi**, deducted on the 1 No.lu. GİB rulings 2021 and 27.03.2026 | https://www.fatiharas.com/yapay-zeka-aboneligi-kdv-stopaj/ | S | yes |
| Withholding (stopaj) on foreign software payments | Off-the-shelf SaaS: generally none. Custom software or royalty: 20%, which a treaty may reduce | same | S | **yes** |
| Corporate tax | 25% (KVK md. 32) | PwC tax summaries | S | no |
| Domestic minimum corporate tax | 10% of profit before deductions (KVK 32/C, Law 7524). Possible exemption for the first 3 periods of a new company **not confirmed** | Andersen and PwC | S | yes |
| Income tax brackets 2026 (non-wage) | 15% to 190k; 20% to 400k; 27% to 1M; 35% to 5.3M; 40% above | GVK Tebliğ 332, https://www.resmigazete.gov.tr/eskiler/2025/12/20251231M5-30.pdf | P | no |
| Young-entrepreneur exemption (GVK 20/A) | Profit up to 400,000 TL exempt in 2026 for the first 3 years; founder under 29; şahıs şirketi | muhasebenews, haberturk | S | yes |
| Minimum wage 2026 | Gross 33,030.00 / net 28,075.50 TL | https://csgb.gov.tr/poco-pages/asgari-ucret/ | P | no |
| Minimum wage 2027 | **Not announced** at 16.12.2026 | — | — | — |
| Employer cost of one minimum-wage employee | 40,874.63 TL without incentive; 40,214.03 TL with the 2-point discount | csgb (the page's footnote conflicts: 20.75% vs 21.75%) | P | yes |
| Bağ-Kur minimum, 2026 | 11,808.23 TL/month (33,030 × 35.75%) | SGK Genelge 2026/2, https://www.ismmmo.org.tr/dosya/5846/Mevzuat-Dosya/09012026-2026-2-prime-esas-kazanclar.pdf | P | yes |
| Stamp tax (contracts) | 0.948% | DV Tebliğ 71, https://www.resmigazete.gov.tr/eskiler/2025/12/20251231M5-25.pdf | P | no |
| Invoice threshold (VUK 232), 2026 | 12,000 TL | VUK Tebliğ 588, https://www.resmigazete.gov.tr/eskiler/2025/12/20251231M5-31.pdf | P | no |
| e-Fatura obligation | From gross sales of 3M TL, from 1 July of the following year. Voluntary registration possible | GİB 2025 e-Fatura infographic | P | yes |
| e-Arşiv | Invoices must be electronic regardless of amount from 1.1.2026. Deferred to 1.1.2027 for basit usul and işletme esası taxpayers | Tebliğ 589 + TÜRMOB | P + S | yes |
| e-Defter | Balance-sheet taxpayers starting on or after 1.1.2025 must use it from their start date | GİB e-Defter infographic | P | no |
| SMMM minimum fee 2026 | Limited şirket, service, Group 1: 3,606 TL/month (no employees), 3,864 TL (1–3 employees), KDV included. Istanbul +35% gives 4,868.10 / 5,216.40 TL | Tariff in RG 17.12.2025, https://www.resmigazete.gov.tr/eskiler/2025/12/20251217-2-1.pdf | P | no |
| VUK mük. 355/12 fine (unconnected order software) | About 200,000 TL per finding at 2024 rates, capped at 20M TL a year. **2026 amount not checked** | docs/research/research-turkiye-pos.md | S | yes |

## 3. Competitor prices

Status: "published" means on the vendor's own page; "hidden" means contact-for-price. None of these are estimates.

### Order-ready calling

| Company | Plan | Price | KDV | Status | URL |
|---|---|---|---|---|---|
| QRtake | Free / Basic / Pro / Enterprise | €0 / **€19** (€29 struck through) / **€49** (€99 struck through) / custom | not stated | published | https://qrtake.com/en |
| Dorak (Jordan) | Monthly / annual | 20 JOD/month; 150 JOD/year; no setup fee; first month free | not stated | published | https://dorakjo.com |
| WOWBS Digital | — | Domain is parked; no product | — | — | wowbs.com |
| Physical pager, Syscall GP-1000T, 10 discs | set | 24,242.40 TL | incl. | published | poskasa.com.tr |
| Physical pager, Syscall GP101R + GP-2000T | set | 32,432.40 TL | incl. | published | poskasa.com.tr |
| Physical pager, 10-unit guest-call set | set | $625 + KDV; spare receiver $110 + KDV | excl. | published | sistemim.com |

No Turkish SaaS with a published price was found for "sipariş hazır bildirim", "dijital çağrı cihazı" or "QR çağrı sistemi".

### QR menu and table ordering

| Company | Plans and price (TL) | KDV | Status | URL |
|---|---|---|---|---|
| QRİşletme | 0 / 299 / 799 per month | not stated | published | qrisletme.com/fiyatlar |
| VOKO | 499/month (749 struck through) or 4,999/year | not stated | published | vokopro.com |
| SELF'S QR | 5,000 / 7,000 per year; free setup | not stated | published | selfsqr.com |
| karekod.org | 3,500 one-time; ordering +350/month | not stated | published | karekod.org/qr-menu-fiyat.html |
| FineDine | 900 / 2,025 / 3,525 per month, billed annually | not stated | published | finedinemenu.com/tr/fiyatlandirma |
| Menulux | "from $5 per month" | — | "from" price only | menulux.com |
| Masama | — | — | hidden | masama.com.tr |

### Cloud POS

| Company | Plans and price | KDV | Status | URL |
|---|---|---|---|---|
| Adisyo | Lite 1,250/month or 12,500/year; Standart 1,850 or 18,500; Pro 2,580 or 25,800. ÖKC integration +565/month; loyalty +565; QR menu +546. No setup fee | + KDV (annual stated) | published | adisyo.com/fiyatlar |
| robotPOS | $1,950 one-time licence; terminal $750; modules $25–45/month | excl. | published (monthly fee hidden) | robotpos.com/fiyatlandirma |
| SambaPOS | V5 Pro $339 one-time | — | published | sambapos.com |
| Simpra | — | — | hidden (third parties say "from €39") | simprasuite.com |

### Loyalty

| Company | Price | Status | URL |
|---|---|---|---|
| Mahalle Kart | 0 / 490 TL per month; Wallet support on the free plan | published | mahallekart.com/fiyatlar |
| Loyaltix | 299 TL/month or 2,990/year | published | loyaltix.tr |
| Sadakio | 1,290 TL/month | published | sadakio.com |
| Loopy Loyalty | $25 / 69 / 95 per month | published | loopyloyalty.com/pricing |
| Stamp Me | €29 / 49 / 169 per month | published | stampme.com/pricing |
| Redikto | 999 / 2,499 / 4,999 + KDV | search snippet only, **not verified** | redikto.com.tr |

## 4. Service and infrastructure costs

| Item | Price | Read | URL |
|---|---|---|---|
| Hetzner CPX22 / CPX32 / CPX42 | €19.99 / 35.99 / 69.99 per month (Nuremberg) | P | hetzner.com/cloud/regular-performance |
| Hetzner CCX13 / CCX23 / CCX33 | €43.49 / 86.49 / 138.99 per month | P | hetzner.com/cloud/general-purpose |
| Hetzner price rises | 1.4.2026 confirmed. A second round on 15.6.2026 is reported by the press. Cost-optimised plans are currently unavailable | P / S | hetzner.com/pressroom/statement-price-adjustment |
| Hetzner Object Storage | €6.49/month for 1 TB storage + 1 TB egress | P | hetzner.com/storage/object-storage |
| DigitalOcean (droplets + managed Postgres + Valkey) | $24 + $15.15 + $15 | P | digitalocean.com/pricing |
| Sentry Team | $26/month (annual billing) | P | sentry.io/pricing |
| UptimeRobot Solo | $9/month (annual billing) | P | uptimerobot.com/pricing |
| GitHub Team | $4/user/month | P | github.com/pricing |
| Google Workspace Business Starter (TR) | ₺71.20/user/month, 1-year commitment, excl. tax | P | workspace.google.com/intl/tr/pricing.html |
| Domains at Natro | .com renewal 1,178.94 TL; .com.tr renewal 1,025.10 TL | P | natro.com |
| iyzico | Corporate offer 4.29% + 0.25 TL per charge (BSMV incl.). Subscription package ₺199/month after 3 months. Settlement: weekly, about 3 weeks later | P | iyzico.com/fiyatlandirma ; iyzico.com/en/business/subscription-system |
| PayTR | Time-limited 2.19% offer for new merchants; standard rate per merchant | P (offer) | paytr.com |
| Param | TCMB suspended some of its payment services, 30.04.2026 | S | webrazzi.com, 01.05.2026 |
| Stripe | Türkiye-based merchants not supported | P | stripe.com/global |
| Paddle (merchant of record) | 5% + $0.50 per transaction; TRY supported | P | paddle.com/pricing |
| Paraşüt e-Fatura | 1,800 TL + KDV/year with 120 credits; 50 extra credits = 210 TL + KDV | P | parasut.com/on-muhasebe-fiyatlari |
| BizimHesap credits | 1,000 = 1,800 TL; 10,000 = 13,500 TL + KDV | P | bizimhesap.com/fiyatlar |
| SMS (Netgsm, İleti Merkezi, Verimor) | About 0.15–0.17 TL per SMS, incl. KDV and ÖİV, in 10k–100k packs | P | vendor price pages |
| WhatsApp Business Platform | Per message since 1.7.2025. Türkiye utility rate not read (third party: ~$0.0055) | P (model) / S (rate) | developers.facebook.com/docs/whatsapp/pricing |
| Apple Developer Program | $99/year; no TRY price published (one user report: ₺1,029, August 2026) | P / S | developer.apple.com/programs/enroll |
| Claude Haiku 5.5 | $0.10 input / $0.50 output per million tokens | P | platform.claude.com/docs/en/about-claude/pricing |
| Instagram and Google Ads in Türkiye | CPM ₺15–120; search CPC about ₺5–11 | S, low confidence | braverytechnology.com, 10.04.2026 |

## 5. Still unverified

These need written quotes or answers before we rely on them:

- ÖKC vendor integration fees.
- PayTR and iyzico subscription commissions, in writing.
- The e-invoice provider's API pricing.
- The printed-kit cost.
- The TRY price of the Apple Developer Program.
- WhatsApp's Türkiye rate.
- The 2026 amount of the VUK 355/12 fine.
- The 2027 minimum wage.
- Market accountant fees (above the legal minimum).
