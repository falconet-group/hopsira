"""Hopsira financial model (CFO audit, 16 December 2026).

Builds docs/finance/hopsira-financial-model.xlsx with live formulas, and prints
the same numbers computed in Python so the markdown report can quote them.

Run (openpyxl is not in the repo; install it outside the repo):
    PYTHONPATH=D:/claude-tmp/pylib python docs/finance/model/build_model.py

Every input carries a status: CONFIRMED (primary source read), SECONDARY,
ESTIMATE (vendor price applied to an assumed usage), ASSUMPTION (planning
figure, no data yet) or PLACEHOLDER (a number the founders must supply).
All money is TRY excluding KDV unless the label says otherwise.
"""
from __future__ import annotations

import json
import math
import os
import sys

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_XLSX = os.path.join(HERE, "..", "hopsira-financial-model.xlsx")
OUT_JSON = os.path.join(HERE, "model-output.json")

# --------------------------------------------------------------------------
# Inputs. name: (value, unit, status, source/note)
# --------------------------------------------------------------------------
INPUTS: list[tuple[str, str, float, str, str, str]] = [
    # section, name, value, unit, status, source
    ("Exchange rates and macro", "usd_try", 51.1883, "TRY per USD", "CONFIRMED",
     "TCMB ForexBuying 16.12.2026, https://www.tcmb.gov.tr/kurlar/today.xml"),
    ("Exchange rates and macro", "eur_try", 54.8850, "TRY per EUR", "CONFIRMED",
     "TCMB ForexBuying 16.12.2026, same file"),
    ("Exchange rates and macro", "usd_try_growth_m", 0.0153, "per month", "ASSUMPTION",
     "Last 12 months USD/TRY +20.07% (TCMB 16.12.2025 to 16.12.2026) continued: 1.2007^(1/12)-1"),
    ("Exchange rates and macro", "eur_try_growth_m", 0.0076, "per month", "ASSUMPTION",
     "Last 12 months EUR/TRY +9.51% continued: 1.0951^(1/12)-1"),
    ("Exchange rates and macro", "cpi_m", 0.0221, "per month", "ASSUMPTION",
     "TÜFE Nov 2026 30.08% annual (SBB, 03.12.2026) continued: 1.3008^(1/12)-1"),
    ("Exchange rates and macro", "policy_rate", 0.36, "per year", "CONFIRMED",
     "TCMB decision 10.12.2026 (2026-53), 1-week repo 36%"),
    ("Taxes", "kdv", 0.20, "rate", "SECONDARY",
     "KDV general rate 20% (CB Kararı 7346, from 10.07.2023). SMMM to confirm"),
    ("Taxes", "corp_tax", 0.25, "rate", "SECONDARY",
     "Kurumlar vergisi 25% (KVK md. 32). Minimum 10% domestic corporate tax (32/C) to be checked by SMMM"),
    # Prices
    ("Prices (approved, D6)", "price_basic", 1049, "TRY/month + KDV", "CONFIRMED",
     "spec/02 §3.1, founder decision D6"),
    ("Prices (approved, D6)", "price_pro", 2699, "TRY/month + KDV", "CONFIRMED",
     "spec/02 §3.1, founder decision D6"),
    ("Prices (proposal)", "price_kasa", 2149, "TRY/branch/month + KDV, on top of Pro", "ASSUMPTION",
     "spec/02 §3.2 working proposal, not approved"),
    ("Prices (approved, D6)", "annual_months_paid", 10, "months paid for 12", "ASSUMPTION",
     "spec/02 proposal kept in approved spec"),
    ("Prices (approved, D6)", "price_review_q", 0.0230, "per quarter", "ASSUMPTION",
     "D6 rule: lira = EUR x TCMB rate, reviewed quarterly. Uses EUR/TRY trend 1.0951^(1/4)-1"),
    # Variable costs
    ("Variable costs", "gw_pct", 0.0429, "of VAT-inclusive charge", "CONFIRMED",
     "iyzico corporate offer 4.29% + 0.25 TL, BSMV incl., iyzico.com/fiyatlandirma (16.12.2026). PayTR quote pending"),
    ("Variable costs", "gw_fixed", 0.25, "TRY per charge", "CONFIRMED", "iyzico, same page"),
    ("Variable costs", "einv_cost", 4.0, "TRY per invoice", "ESTIMATE",
     "Paraşüt credits 50 = 210 TL + KDV (4.20/invoice); BizimHesap 1.35-1.80 at volume"),
    ("Variable costs", "support_rate", 400, "TRY per support hour (loaded)", "ASSUMPTION",
     "1.5 x minimum-wage employer cost 40,214 TL / 150 productive h. Replace with real salary"),
    ("Variable costs", "sup_min_basic", 20, "minutes/month per Başlangıç venue", "ASSUMPTION", "no data yet"),
    ("Variable costs", "sup_min_pro", 40, "minutes/month per Pro venue", "ASSUMPTION",
     "Sadakat + Apple Wallet wizard add support load"),
    ("Variable costs", "sup_min_kasa", 90, "minutes/month per Kasa branch", "ASSUMPTION", "POS support is heavier"),
    ("Variable costs", "sup_min_free", 5, "minutes/month per free venue", "ASSUMPTION", "self-serve help"),
    ("Variable costs", "infra_base_eur", 80, "EUR/month floor", "ESTIMATE",
     "Hetzner build at 50 venues ~EUR 82 (2x CPX22 + CPX32 + object storage), prices read 16.12.2026"),
    ("Variable costs", "infra_per_venue_eur", 0.33, "EUR/month per active venue", "ESTIMATE",
     "fits EUR 264 at 500 and EUR 740 at 2,000 active venues"),
    ("Variable costs", "okc_fee", 300, "TRY/branch/month (Kasa)", "PLACEHOLDER",
     "ÖKC vendor fee unknown, negotiated. Adisyo charges +565/month for its ÖKC integration"),
    # Acquisition
    ("Acquisition", "onboard_free", 400, "TRY per new active venue", "ASSUMPTION",
     "printed kit ~250 (needs print quote) + travel ~150"),
    ("Acquisition", "onboard_visit", 800, "TRY per on-site visit (2 h)", "ASSUMPTION", "2 h x support_rate"),
    ("Acquisition", "commission_months", 1, "months of subscription per new paid venue", "ASSUMPTION",
     "docs/05 field sales commission"),
    ("Acquisition", "onboard_kasa", 4000, "TRY per Kasa branch go-live (half day + travel)", "ASSUMPTION",
     "spec/02 §5: half a day on site"),
    # Fixed costs (monthly, Dec 2026 prices)
    ("Fixed costs / month", "fx_accountant", 4056.75, "TRY", "CONFIRMED (floor)",
     "2026 SMMM minimum tariff, Ltd, Istanbul +35%: 4,868.10 incl. KDV (RG 17.12.2025). Market is higher"),
    ("Fixed costs / month", "fx_tools_usd", 43, "USD", "ESTIMATE",
     "Sentry Team 26 + UptimeRobot Solo 9 + GitHub Team 2 x 4"),
    ("Fixed costs / month", "fx_workspace", 142.40, "TRY", "ESTIMATE", "Google Workspace TR 71.20 x 2 users"),
    ("Fixed costs / month", "fx_domains", 183.67, "TRY", "ESTIMATE", ".com 1,178.94 + .com.tr 1,025.10 per year / 12 (Natro)"),
    ("Fixed costs / month", "fx_apple_usd", 8.25, "USD", "CONFIRMED", "Apple Developer 99 USD/year / 12"),
    ("Fixed costs / month", "fx_iyzico_pkg", 199, "TRY", "CONFIRMED", "iyzico subscription package after first 3 months"),
    ("Fixed costs / month", "fx_einv_pkg", 150, "TRY", "CONFIRMED", "Paraşüt e-Fatura 1,800 TL + KDV / year"),
    ("Fixed costs / month", "fx_other", 2000, "TRY", "PLACEHOLDER",
     "phone/WhatsApp line, bank fees, office, travel not provided. Replace with actuals"),
    ("Fixed costs / month", "bagkur_per_founder", 11808.23, "TRY", "CONFIRMED",
     "Bağ-Kur 2026 minimum, 33,030 x 35.75% (SGK Genelge 2026/2)"),
    ("Fixed costs / month", "founders_insured", 2, "people", "PLACEHOLDER",
     "number of founders paying Bağ-Kur through Hopsira; not provided"),
    ("Fixed costs / month", "founder_pay", 0, "TRY", "PLACEHOLDER",
     "founder salaries: not provided; model shows results before founder pay"),
    ("One-off", "oneoff_setup", 82328, "TRY", "ASSUMPTION",
     "docs/05 EUR 1,500 upper estimate (company, trademark, KVKK, lawyer) x 54.885; quotes pending"),
    # Founding offer (decision log P-09). Used only by the 'Founding offer' sheet and scenario runs.
    ("Founding offer (P-09, proposal)", "fo_price", 19990, "TRY per year + KDV, Pro, prepaid by EFT", "ASSUMPTION",
     "Proposal P-09, not approved. Fixed for the first 12 months"),
    ("Founding offer (P-09, proposal)", "fo_cap", 100, "venues", "ASSUMPTION", "first 100 paying venues only"),
    ("Founding offer (P-09, proposal)", "fo_take", 0.50, "share of new paying venues that choose it", "ASSUMPTION",
     "no data; tested 30-70% in the sensitivity table"),
    ("Founding offer (P-09, proposal)", "fo_refund", 0.05, "share refunded under 30-day guarantee", "ASSUMPTION", "no data"),
    ("Founding offer (P-09, proposal)", "fo_renew", 0.65, "share renewing after 12 months", "ASSUMPTION",
     "renewal is onto normal Pro annual (price_pro x annual_months_paid x price index), a ~35% rise; tested 50-80%"),
    ("Founding offer (P-09, proposal)", "fo_conv_uplift", 0.0, "extra free-to-paid conversion while the offer is open", "ASSUMPTION",
     "0 in the base run (no credit taken); +25% shown as a sensitivity"),
]

SCEN_PARAMS = [
    # name, cons, base, amb, unit, note
    ("new_start_m", 3, 3, 2, "month", "first month with new active venues (Jan 2027 = 1); Çağrı ships after phases 1-2"),
    ("new_target", 60, 150, 300, "venues/month", "docs/05 month-12 run rate of new active venues"),
    ("ramp_months", 10, 10, 10, "months", "linear ramp to target"),
    ("paid_start_m", 5, 4, 4, "month", "first paid month (pilots free 60 days; müşavir opinion gates sales)"),
    ("conv_m", 0.03, 0.05, 0.07, "share of free venues per month", "free-to-paid; docs/02 assumes 15-25% within 3 months (~5-9%/month); realistic set below that"),
    ("free_churn_m", 0.06, 0.05, 0.04, "per month", "free venues going inactive"),
    ("paid_churn_m", 0.045, 0.035, 0.03, "per month", "docs/05"),
    ("mix_basic", 0.85, 0.80, 0.75, "share of paid on Başlangıç", "docs/05; rest on Pro"),
    ("mkt_start_m", 4, 3, 2, "month", ""),
    ("mkt_month", 10000, 20000, 35000, "TRY/month at Dec 2026 prices", "PLACEHOLDER: no marketing budget given"),
]

MONTHS = 36

inp = {name: val for (_s, name, val, _u, _st, _src) in INPUTS}
SCEN = ["Conservative", "Realistic", "Optimistic"]
scen = {i: {p[0]: p[1 + i] for p in SCEN_PARAMS} for i in range(3)}


def month_label(m: int) -> str:
    y = 2027 + (m - 1) // 12
    mm = (m - 1) % 12 + 1
    return f"{y}-{mm:02d}"


# --------------------------------------------------------------------------
# Python simulation (mirrors the spreadsheet formulas)
# --------------------------------------------------------------------------
def fixed_base_try() -> float:
    return (inp["fx_accountant"] + inp["fx_tools_usd"] * inp["usd_try"] + inp["fx_workspace"]
            + inp["fx_domains"] + inp["fx_apple_usd"] * inp["usd_try"] + inp["fx_iyzico_pkg"]
            + inp["fx_einv_pkg"] + inp["fx_other"])


def simulate(i: int, include_bagkur: bool = True, mkt_scale: float = 1.0, offer: dict | None = None) -> list[dict]:
    """Monthly simulation. With offer (a dict of fo_* overrides, {} for the Inputs values), new paying
    venues can take the founding offer (P-09): Pro, one year prepaid by EFT, renewing onto normal Pro annual."""
    p = scen[i]
    fo = None if offer is None else {k: offer.get(k, inp[k]) for k in
                                     ("fo_price", "fo_cap", "fo_take", "fo_refund", "fo_renew", "fo_conv_uplift")}
    rows = []
    free = paid = 0.0
    cum = 0.0
    cum_ebitda = 0.0
    cum_cash = 0.0
    contracts: list[list[float]] = []  # [start month, venues, annual price excl. KDV]
    fo_sold = 0.0
    for m in range(1, MONTHS + 1):
        pidx = (1 + inp["price_review_q"]) ** ((m - 1) // 3)
        cidx = (1 + inp["cpi_m"]) ** (m - 1)
        eur = inp["eur_try"] * (1 + inp["eur_try_growth_m"]) ** (m - 1)
        usd = inp["usd_try"] * (1 + inp["usd_try_growth_m"]) ** (m - 1)
        new = 0.0 if m < p["new_start_m"] else min(p["new_target"], p["new_target"] * (m - p["new_start_m"] + 1) / p["ramp_months"])
        open_offer = fo is not None and fo_sold < fo["fo_cap"]
        conv_rate = p["conv_m"] * (1 + (fo["fo_conv_uplift"] if open_offer else 0.0))
        conv = free * conv_rate if m >= p["paid_start_m"] else 0.0
        fchurn = free * p["free_churn_m"]
        free_end = free + new - conv - fchurn
        # founding offer: split this month's conversions
        fo_new = min(conv * fo["fo_take"], fo["fo_cap"] - fo_sold) if open_offer else 0.0
        fo_sold += fo_new
        fo_keep = fo_new * (1 - fo["fo_refund"]) if fo else 0.0
        conv_monthly = conv - fo_new
        pchurn = paid * p["paid_churn_m"]
        paid_end = paid + conv_monthly - pchurn
        # annual contracts: renew or leave at 12 months, then add this month's founding venues
        cash_annual = 0.0
        renewed = 0.0
        if fo is not None:
            nxt = []
            for (s0, n, price) in contracts:
                if m - s0 == 12:
                    n2 = n * fo["fo_renew"]
                    renewed += n2
                    price2 = inp["price_pro"] * inp["annual_months_paid"] * pidx
                    if n2 > 0:
                        nxt.append([m, n2, price2])
                        cash_annual += n2 * price2
                else:
                    nxt.append([s0, n, price])
            if fo_keep > 0:
                nxt.append([m, fo_keep, fo["fo_price"]])
                cash_annual += fo_keep * fo["fo_price"]
            contracts = nxt
        annual_n = sum(c[1] for c in contracts)
        rev_annual = sum(c[1] * c[2] / 12 for c in contracts)
        active = free_end + paid_end + annual_n
        arpu = (p["mix_basic"] * inp["price_basic"] + (1 - p["mix_basic"]) * inp["price_pro"]) * pidx
        mrr = paid_end * arpu + rev_annual
        gw = paid_end * (arpu * (1 + inp["kdv"]) * inp["gw_pct"] + inp["gw_fixed"])  # annual paid by EFT: no card fee
        einv = (paid_end + annual_n / 12) * inp["einv_cost"] * cidx
        infra = (inp["infra_base_eur"] + inp["infra_per_venue_eur"] * active) * eur
        sup_min_paid = p["mix_basic"] * inp["sup_min_basic"] + (1 - p["mix_basic"]) * inp["sup_min_pro"]
        support = (paid_end * sup_min_paid + annual_n * inp["sup_min_pro"] + free_end * inp["sup_min_free"]) / 60 * inp["support_rate"] * cidx
        cogs = gw + einv + infra + support
        gp = mrr - cogs
        mkt = p["mkt_month"] * mkt_scale * cidx if m >= p["mkt_start_m"] else 0.0
        onboard = new * inp["onboard_free"] * cidx + fo_new * inp["onboard_visit"] * cidx
        comm = conv_monthly * arpu * inp["commission_months"] + (fo_new * fo["fo_price"] / 12 * inp["commission_months"] if fo else 0.0)
        fixed = fixed_base_try() * cidx
        bagkur = inp["bagkur_per_founder"] * inp["founders_insured"] * cidx if include_bagkur else 0.0
        founder = inp["founder_pay"] * cidx
        oneoff = inp["oneoff_setup"] if m == 1 else 0.0
        opex = mkt + onboard + comm + fixed + bagkur + founder + oneoff
        ebitda = gp - opex
        cum_ebitda += ebitda
        tax = max(0.0, min(ebitda, cum_ebitda)) * inp["corp_tax"] if cum_ebitda > 0 else 0.0
        net = ebitda - tax
        cum += net
        cum_cash += net + cash_annual - rev_annual  # prepaid cash in, less the revenue already counted in net
        rows.append(dict(m=m, label=month_label(m), new=new, conv=conv, free=free_end, paid=paid_end + annual_n,
                         paid_monthly=paid_end, annual_n=annual_n, fo_new=fo_new, renewed=renewed,
                         active=active, arpu=arpu, mrr=mrr, gw=gw, einv=einv, infra=infra, support=support,
                         cogs=cogs, gp=gp, gm=(gp / mrr if mrr else 0.0), mkt=mkt, onboard=onboard, comm=comm,
                         fixed=fixed, bagkur=bagkur, oneoff=oneoff, opex=opex, ebitda=ebitda, tax=tax,
                         net=net, cum=cum, cash=cum_cash, cash_annual=cash_annual, usd=usd, eur=eur,
                         mrr_usd=mrr / usd, pchurn=pchurn, acq=mkt + onboard + comm))
        free, paid = free_end, paid_end
    return rows


def unit_economics() -> dict:
    """Per-package monthly economics at Dec 2026 prices, monthly billing."""
    k = inp["kdv"]
    hosting_paid = 30.0  # TRY/month per paid venue, ~EUR 0.53 at 500 venues (EUR 264 / 500) x 54.885
    hosting_free = 30.0
    out = {}
    plans = {
        "Başlangıç": (inp["price_basic"], inp["sup_min_basic"], 0.0),
        "Pro": (inp["price_pro"], inp["sup_min_pro"], 0.0),
        "Kasa add-on (proposal)": (inp["price_kasa"], inp["sup_min_kasa"], inp["okc_fee"]),
    }
    for name, (price, smin, extra) in plans.items():
        gw = price * (1 + k) * inp["gw_pct"] + inp["gw_fixed"]
        sup = smin / 60 * inp["support_rate"]
        direct = gw + inp["einv_cost"] + hosting_paid + sup + extra
        gp = price - direct
        out[name] = dict(price=price, price_incl_kdv=price * (1 + k), kdv=price * k, gateway=gw,
                         einv=inp["einv_cost"], hosting=hosting_paid, support=sup, other=extra,
                         direct=direct, gp=gp, gm=gp / price, annual=price * 12,
                         annual_prepaid=price * inp["annual_months_paid"])
    free_cost = hosting_free + inp["sup_min_free"] / 60 * inp["support_rate"]
    out["Ücretsiz (cost only)"] = dict(price=0, direct=free_cost, gp=-free_cost, hosting=hosting_free,
                                       support=inp["sup_min_free"] / 60 * inp["support_rate"])
    return out


def annual_plan_value() -> dict:
    """Value of 'pay 10 for 12' vs monthly billing, with TRY time value at the policy rate."""
    r = (1 + inp["policy_rate"]) ** (1 / 12) - 1
    q = inp["price_review_q"]
    cpi_q = (1 + inp["cpi_m"]) ** 3 - 1
    pv_flat = sum(1 / (1 + r) ** j for j in range(12))
    pv_eur_indexed = sum((1 + q) ** (j // 3) / (1 + r) ** j for j in range(12))
    pv_cpi_indexed = sum((1 + cpi_q) ** (j // 3) / (1 + r) ** j for j in range(12))
    paid = inp["annual_months_paid"]
    return dict(monthly_rate=r, pv_flat=pv_flat, pv_eur_indexed=pv_eur_indexed, pv_cpi_indexed=pv_cpi_indexed,
                disc_vs_flat=1 - paid / pv_flat, disc_vs_eur=1 - paid / pv_eur_indexed,
                disc_vs_cpi=1 - paid / pv_cpi_indexed, nominal_disc=1 - paid / 12)


# --------------------------------------------------------------------------
# Spreadsheet
# --------------------------------------------------------------------------
BOLD = Font(bold=True)
HEAD = PatternFill("solid", fgColor="1F2A44")
HEADF = Font(bold=True, color="FFFFFF")
STATUS_FILL = {
    "CONFIRMED": "DDEFD9", "CONFIRMED (floor)": "DDEFD9", "SECONDARY": "FFF2CC",
    "ESTIMATE": "FFF2CC", "ASSUMPTION": "FCE4D6", "PLACEHOLDER": "F4CCCC",
}


def header(ws, row, values):
    for c, v in enumerate(values, 1):
        cell = ws.cell(row=row, column=c, value=v)
        cell.fill = HEAD
        cell.font = HEADF
        cell.alignment = Alignment(wrap_text=True, vertical="top")


def build_xlsx(results, ue, apv, offer_data=None):
    wb = Workbook()
    # README
    ws = wb.active
    ws.title = "README"
    lines = [
        "Hopsira financial model, CFO audit of 16 December 2026",
        "All money in TRY excluding KDV unless a label says otherwise. USD is reporting only, at TCMB ForexBuying.",
        "Change inputs on the Inputs sheet (column C). Forecast sheets recalculate.",
        "Status colours: green CONFIRMED (primary source), yellow SECONDARY/ESTIMATE, orange ASSUMPTION, red PLACEHOLDER (founders must supply).",
        "Founder salaries are not included (not provided). Bağ-Kur for 2 founders is included as a placeholder count.",
        "Kasa and Kurumsal revenue are excluded from the forecast: Kasa is gated on an ÖKC partner, Kurumsal has no price.",
        "Forecast sheets bill every paying venue monthly. The Founding offer sheet (proposal P-09) adds one-year prepaid Pro and its cash effect; it is computed by build_model.py (values, not formulas).",
        "KDV is excluded from revenue and costs; it is a pass-through balance with the tax office.",
        "Built by docs/finance/model/build_model.py. Report: docs/finance/financial-master-report.md",
    ]
    for i, l in enumerate(lines, 1):
        ws.cell(row=i, column=1, value=l).font = BOLD if i == 1 else Font()
    ws.column_dimensions["A"].width = 130

    # Inputs
    wi = wb.create_sheet("Inputs")
    header(wi, 1, ["Section", "Name", "Value", "Unit", "Status", "Source / note"])
    addr = {}
    r = 2
    for (sec, name, val, unit, status, src) in INPUTS:
        wi.cell(row=r, column=1, value=sec)
        wi.cell(row=r, column=2, value=name)
        wi.cell(row=r, column=3, value=val)
        wi.cell(row=r, column=4, value=unit)
        c = wi.cell(row=r, column=5, value=status)
        c.fill = PatternFill("solid", fgColor=STATUS_FILL.get(status, "FFFFFF"))
        wi.cell(row=r, column=6, value=src)
        addr[name] = f"Inputs!$C${r}"
        r += 1
    r += 1
    wi.cell(row=r, column=1, value="Scenario parameters").font = BOLD
    r += 1
    header(wi, r, ["Parameter", "Conservative", "Realistic", "Optimistic", "Unit", "Note"])
    r += 1
    saddr = {}
    for (name, c0, c1, c2, unit, note) in SCEN_PARAMS:
        wi.cell(row=r, column=1, value=name)
        for j, v in enumerate((c0, c1, c2)):
            wi.cell(row=r, column=2 + j, value=v)
            saddr[(name, j)] = f"Inputs!${get_column_letter(2 + j)}${r}"
        wi.cell(row=r, column=5, value=unit)
        wi.cell(row=r, column=6, value=note)
        r += 1
    r += 1
    wi.cell(row=r, column=1, value="Derived: fixed costs per month at Dec 2026 prices (TRY)").font = BOLD
    wi.cell(row=r, column=3, value=(
        f"={addr['fx_accountant']}+{addr['fx_tools_usd']}*{addr['usd_try']}+{addr['fx_workspace']}"
        f"+{addr['fx_domains']}+{addr['fx_apple_usd']}*{addr['usd_try']}+{addr['fx_iyzico_pkg']}"
        f"+{addr['fx_einv_pkg']}+{addr['fx_other']}"))
    addr["fixed_base"] = f"Inputs!$C${r}"
    for col, w in zip("ABCDEF", (26, 22, 14, 34, 16, 110)):
        wi.column_dimensions[col].width = w

    # Unit economics sheet (formulas)
    wu = wb.create_sheet("Unit economics")
    header(wu, 1, ["Line (TRY / month / venue, excl. KDV)", "Başlangıç", "Pro", "Kasa add-on (proposal)", "Ücretsiz", "Formula / note"])
    A = addr
    host = 30
    rows_u = [
        ("List price", f"={A['price_basic']}", f"={A['price_pro']}", f"={A['price_kasa']}", 0, "approved D6 (Kasa: proposal)"),
        ("KDV charged on top (not revenue)", "=B2*" + A['kdv'], "=C2*" + A['kdv'], "=D2*" + A['kdv'], 0, "price x 20%"),
        ("Amount the venue pays", "=B2+B3", "=C2+C3", "=D2+D3", 0, "card charge is on this amount"),
        ("Gateway fee (iyzico)", f"=B4*{A['gw_pct']}+{A['gw_fixed']}", f"=C4*{A['gw_pct']}+{A['gw_fixed']}", f"=D4*{A['gw_pct']}+{A['gw_fixed']}", 0, "4.29% x VAT-incl. + 0.25"),
        ("e-Arşiv / e-Fatura invoice", f"={A['einv_cost']}", f"={A['einv_cost']}", f"={A['einv_cost']}", 0, "per invoice"),
        ("Hosting allocation", host, host, host, host, "EUR 264 / 500 venues x 54.885 ≈ 29 TL (estimate)"),
        ("Support time", f"={A['sup_min_basic']}/60*{A['support_rate']}", f"={A['sup_min_pro']}/60*{A['support_rate']}", f"={A['sup_min_kasa']}/60*{A['support_rate']}", f"={A['sup_min_free']}/60*{A['support_rate']}", "minutes x loaded hourly cost"),
        ("ÖKC vendor fee", 0, 0, f"={A['okc_fee']}", 0, "placeholder, Kasa only"),
        ("Direct cost to serve", "=SUM(B5:B9)", "=SUM(C5:C9)", "=SUM(D5:D9)", "=SUM(E5:E9)", ""),
        ("Gross profit", "=B2-B10", "=C2-C10", "=D2-D10", "=E2-E10", ""),
        ("Gross margin", "=IF(B2=0,0,B11/B2)", "=IF(C2=0,0,C11/C2)", "=IF(D2=0,0,D11/D2)", "n/a", ""),
        ("Paid churn per month (realistic)", f"={saddr[('paid_churn_m',1)]}", f"={saddr[('paid_churn_m',1)]}", 0.02, "", "Kasa 2% from spec/02 §5"),
        ("Lifetime (months) = 1 / churn", "=1/B13", "=1/C13", "=1/D13", "", ""),
        ("LTV (gross profit) = GP x lifetime", "=B11*B14", "=C11*C14", "=D11*D14", "", "before CAC"),
        ("Annual price (12 x list)", "=B2*12", "=C2*12", "=D2*12", "", ""),
        ("Annual prepaid (pay 10 for 12)", f"=B2*{A['annual_months_paid']}", f"=C2*{A['annual_months_paid']}", "", "", ""),
    ]
    for i, row in enumerate(rows_u, 2):
        for j, v in enumerate(row, 1):
            wu.cell(row=i, column=j, value=v)
    for col, w in zip("ABCDEF", (40, 16, 16, 22, 14, 50)):
        wu.column_dimensions[col].width = w
    for rr in range(2, 18):
        for cc in range(2, 6):
            wu.cell(row=rr, column=cc).number_format = "#,##0.00"
    for cc in range(2, 5):
        wu.cell(row=12, column=cc).number_format = "0.0%"

    # Forecast sheets with formulas
    cols = ["Month#", "Month", "New active venues", "Free→paid", "Free venues (end)", "Paid venues (end)",
            "Active venues", "Price index", "ARPU (TRY)", "MRR (TRY)", "Gateway", "e-invoice",
            "Infra", "Support", "Cost of revenue", "Gross profit", "Gross margin", "Marketing",
            "Onboarding kits/visits", "Sales commission", "Fixed opex", "Bağ-Kur founders",
            "Founder pay", "One-off", "Total opex", "EBITDA", "Corporate tax", "Net profit",
            "Cumulative cash (before VAT timing)", "USD/TRY", "MRR (USD)", "ARR (TRY)", "Cumulative EBITDA"]
    for i, name in enumerate(SCEN):
        wf = wb.create_sheet(f"Forecast {name}")
        header(wf, 1, cols)
        S = lambda p: saddr[(p, i)]
        for m in range(1, MONTHS + 1):
            r = m + 1
            prev = r - 1
            first = m == 1
            pf = "0" if first else f"E{prev}"
            pp = "0" if first else f"F{prev}"
            f = {}
            f["A"] = m
            f["B"] = month_label(m)
            f["C"] = f"=IF(A{r}<{S('new_start_m')},0,MIN({S('new_target')},{S('new_target')}*(A{r}-{S('new_start_m')}+1)/{S('ramp_months')}))"
            f["D"] = f"=IF(A{r}>={S('paid_start_m')},{pf}*{S('conv_m')},0)"
            f["E"] = f"={pf}+C{r}-D{r}-{pf}*{S('free_churn_m')}"
            f["F"] = f"={pp}+D{r}-{pp}*{S('paid_churn_m')}"
            f["G"] = f"=E{r}+F{r}"
            f["H"] = f"=(1+{A['price_review_q']})^INT((A{r}-1)/3)"
            f["I"] = f"=({S('mix_basic')}*{A['price_basic']}+(1-{S('mix_basic')})*{A['price_pro']})*H{r}"
            f["J"] = f"=F{r}*I{r}"
            f["K"] = f"=F{r}*(I{r}*(1+{A['kdv']})*{A['gw_pct']}+{A['gw_fixed']})"
            cidx = f"(1+{A['cpi_m']})^(A{r}-1)"
            f["L"] = f"=F{r}*{A['einv_cost']}*{cidx}"
            f["M"] = f"=({A['infra_base_eur']}+{A['infra_per_venue_eur']}*G{r})*{A['eur_try']}*(1+{A['eur_try_growth_m']})^(A{r}-1)"
            f["N"] = (f"=(F{r}*({S('mix_basic')}*{A['sup_min_basic']}+(1-{S('mix_basic')})*{A['sup_min_pro']})"
                      f"+E{r}*{A['sup_min_free']})/60*{A['support_rate']}*{cidx}")
            f["O"] = f"=K{r}+L{r}+M{r}+N{r}"
            f["P"] = f"=J{r}-O{r}"
            f["Q"] = f"=IF(J{r}=0,0,P{r}/J{r})"
            f["R"] = f"=IF(A{r}>={S('mkt_start_m')},{S('mkt_month')}*{cidx},0)"
            f["S"] = f"=C{r}*{A['onboard_free']}*{cidx}"
            f["T"] = f"=D{r}*I{r}*{A['commission_months']}"
            f["U"] = f"={A['fixed_base']}*{cidx}"
            f["V"] = f"={A['bagkur_per_founder']}*{A['founders_insured']}*{cidx}"
            f["W"] = f"={A['founder_pay']}*{cidx}"
            f["X"] = f"={A['oneoff_setup']}" if first else 0
            f["Y"] = f"=SUM(R{r}:X{r})"
            f["Z"] = f"=P{r}-Y{r}"
            f["AG"] = f"=Z{r}" if first else f"=AG{prev}+Z{r}"
            f["AA"] = f"=IF(AG{r}>0,MAX(0,MIN(Z{r},AG{r}))*{A['corp_tax']},0)"
            f["AB"] = f"=Z{r}-AA{r}"
            f["AC"] = f"=AB{r}" if first else f"=AC{prev}+AB{r}"
            f["AD"] = f"={A['usd_try']}*(1+{A['usd_try_growth_m']})^(A{r}-1)"
            f["AE"] = f"=J{r}/AD{r}"
            f["AF"] = f"=J{r}*12"
            for col, v in f.items():
                cell = wf[f"{col}{r}"]
                cell.value = v
                if col not in ("A", "B"):
                    cell.number_format = "0.0%" if col == "Q" else ("0.000" if col == "H" else "#,##0")
        wf.freeze_panes = "C2"
        for c in range(1, len(cols) + 1):
            wf.column_dimensions[get_column_letter(c)].width = 13
    # Break-even sheet
    wb_ = wb.create_sheet("Break-even")
    header(wb_, 1, ["Item", "Value", "Formula / note"])
    be = [
        ("Blended ARPU, realistic mix (TRY)", f"={saddr[('mix_basic',1)]}*{A['price_basic']}+(1-{saddr[('mix_basic',1)]})*{A['price_pro']}", "80% Başlangıç / 20% Pro"),
        ("Gateway per venue", f"=B2*(1+{A['kdv']})*{A['gw_pct']}+{A['gw_fixed']}", ""),
        ("Support per venue", f"=({saddr[('mix_basic',1)]}*{A['sup_min_basic']}+(1-{saddr[('mix_basic',1)]})*{A['sup_min_pro']})/60*{A['support_rate']}", ""),
        ("Hosting + invoice per venue", f"=30+{A['einv_cost']}", "estimate"),
        ("Free-tier subsidy per paid venue", f"=2.6*(30+{A['sup_min_free']}/60*{A['support_rate']})", "2.6 free venues per paid (docs/05 month 12: 650 free / 250 paid)"),
        ("Contribution per paid venue", "=B2-B3-B4-B5-B6", ""),
        ("Fixed opex (tools, accountant, other)", f"={A['fixed_base']}", ""),
        ("Bağ-Kur (founders insured)", f"={A['bagkur_per_founder']}*{A['founders_insured']}", ""),
        ("Infra floor", f"={A['infra_base_eur']}*{A['eur_try']}", ""),
        ("A. Break-even venues: running costs only", "=(B8+B10)/B7", "no founder pay, no Bağ-Kur, no marketing"),
        ("B. + Bağ-Kur", "=(B8+B9+B10)/B7", ""),
        ("C. + marketing 20,000 TL/month", "=(B8+B9+B10+20000)/B7", "placeholder budget"),
        ("D. + one hire costing 100,000 TL/month (placeholder)", "=(B8+B9+B10+20000+100000)/B7", "replace with a real salary"),
        ("Paid venues for USD 5k MRR", f"=5000*{A['usd_try']}/B2", "revenue target, not profit"),
        ("Paid venues for USD 10k MRR", f"=10000*{A['usd_try']}/B2", ""),
        ("Paid venues for USD 25k MRR", f"=25000*{A['usd_try']}/B2", ""),
        ("Paid venues for USD 50k MRR", f"=50000*{A['usd_try']}/B2", ""),
    ]
    for i, (a, b, c) in enumerate(be, 2):
        wb_.cell(row=i, column=1, value=a)
        wb_.cell(row=i, column=2, value=b).number_format = "#,##0.0"
        wb_.cell(row=i, column=3, value=c)
    wb_.column_dimensions["A"].width = 52
    wb_.column_dimensions["B"].width = 16
    wb_.column_dimensions["C"].width = 70

    if offer_data:
        add_offer_sheet(wb, offer_data)
    wb.save(OUT_XLSX)


def offer_summary(base: list[dict], off: list[dict]) -> dict:
    def first_pos(rows):
        return next((r["label"] for r in rows if r["ebitda"] > 0), "not within 36 months")
    def trough(rows, key):
        r = min(rows, key=lambda x: x[key])
        return round(r[key]), r["label"]
    out = {}
    for tag, rows in (("base", base), ("offer", off)):
        y1 = rows[:12]
        out[tag] = dict(
            y1_revenue=round(sum(r["mrr"] for r in y1)), y1_gp=round(sum(r["gp"] for r in y1)),
            y1_ebitda=round(sum(r["ebitda"] for r in y1)),
            y2_revenue=round(sum(r["mrr"] for r in rows[12:24])), y2_ebitda=round(sum(r["ebitda"] for r in rows[12:24])),
            paid_m12=round(rows[11]["paid"], 1), paid_m24=round(rows[23]["paid"], 1), paid_m36=round(rows[35]["paid"], 1),
            founding_sold=round(sum(r["fo_new"] for r in rows), 1),
            cash_trough=trough(rows, "cash")[0], cash_trough_month=trough(rows, "cash")[1],
            cash_m12=round(rows[11]["cash"]), cash_m24=round(rows[23]["cash"]), cash_m36=round(rows[35]["cash"]),
            first_ebitda_positive=first_pos(rows),
            mrr_m12=round(rows[11]["mrr"]), mrr_m24=round(rows[23]["mrr"]))
    return out


def add_offer_sheet(wb, od):
    ws = wb.create_sheet("Founding offer")
    ws.cell(row=1, column=1, value="Founding offer (decision log P-09, PROPOSED): Pro for 12 months at fo_price + KDV, prepaid by EFT, first fo_cap venues").font = BOLD
    ws.cell(row=2, column=1, value="Values computed by build_model.py from the Inputs sheet (fo_* rows). Cash = cumulative net profit plus prepaid cash not yet earned (before KDV timing).")
    r = 4
    keys = [("y1_revenue", "Revenue, year 1 (2027)"), ("y1_gp", "Gross profit, year 1"), ("y1_ebitda", "EBITDA, year 1"),
            ("y2_revenue", "Revenue, year 2 (2028)"), ("y2_ebitda", "EBITDA, year 2"),
            ("mrr_m12", "Monthly revenue, Dec 2027"), ("mrr_m24", "Monthly revenue, Dec 2028"),
            ("paid_m12", "Paying venues, Dec 2027"), ("paid_m24", "Paying venues, Dec 2028"), ("paid_m36", "Paying venues, Dec 2029"),
            ("founding_sold", "Founding offers sold"),
            ("cash_trough", "Lowest cumulative cash"), ("cash_trough_month", "Month of lowest cash"),
            ("cash_m12", "Cumulative cash, Dec 2027"), ("cash_m24", "Cumulative cash, Dec 2028"), ("cash_m36", "Cumulative cash, Dec 2029"),
            ("first_ebitda_positive", "First month EBITDA positive")]
    for scen_name, d in od["scenarios"].items():
        ws.cell(row=r, column=1, value=scen_name).font = BOLD
        r += 1
        header(ws, r, ["Item", "Current prices (monthly only)", "With founding offer", "Difference"])
        r += 1
        for k, label in keys:
            b, o = d["base"][k], d["offer"][k]
            ws.cell(row=r, column=1, value=label)
            ws.cell(row=r, column=2, value=b)
            ws.cell(row=r, column=3, value=o)
            if isinstance(b, (int, float)) and isinstance(o, (int, float)):
                ws.cell(row=r, column=4, value=f"=C{r}-B{r}")
            for c in (2, 3, 4):
                ws.cell(row=r, column=c).number_format = "#,##0"
            r += 1
        r += 1
    ws.cell(row=r, column=1, value="Sensitivity, Realistic case: take-up x renewal (lowest cash / cumulative cash Dec 2029 / first EBITDA-positive month)").font = BOLD
    r += 1
    header(ws, r, ["Take-up \\ renewal"] + [f"{int(x*100)}% renew" for x in od["renew_grid"]])
    r += 1
    for t in od["take_grid"]:
        ws.cell(row=r, column=1, value=f"{int(t*100)}% take")
        for j, x in enumerate(od["renew_grid"]):
            c = od["sens"][f"{t}|{x}"]
            ws.cell(row=r, column=2 + j, value=f"{c['cash_trough']:,} / {c['cash_m36']:,} / {c['first_ebitda_positive']}")
        r += 1
    r += 1
    u = od["uplift"]
    ws.cell(row=r, column=1, value="Realistic, base offer inputs plus 25% more free-to-paid conversion while the offer is open:").font = BOLD
    r += 1
    for k, label in keys:
        ws.cell(row=r, column=1, value=label)
        ws.cell(row=r, column=3, value=u[k]).number_format = "#,##0"
        r += 1
    ws.column_dimensions["A"].width = 40
    for col in "BCDE":
        ws.column_dimensions[col].width = 34


def main():
    results = {SCEN[i]: simulate(i) for i in range(3)}
    no_bagkur = {SCEN[i]: simulate(i, include_bagkur=False) for i in range(3)}
    ue = unit_economics()
    apv = annual_plan_value()
    offered = {SCEN[i]: simulate(i, offer={}) for i in range(3)}
    take_grid, renew_grid = (0.3, 0.5, 0.7), (0.5, 0.65, 0.8)
    sens = {}
    for t in take_grid:
        for x in renew_grid:
            sens[f"{t}|{x}"] = offer_summary(results["Realistic"], simulate(1, offer={"fo_take": t, "fo_renew": x}))["offer"]
    offer_data = dict(scenarios={n: offer_summary(results[n], offered[n]) for n in SCEN},
                      take_grid=take_grid, renew_grid=renew_grid, sens=sens,
                      uplift=offer_summary(results["Realistic"], simulate(1, offer={"fo_conv_uplift": 0.25}))["offer"])
    build_xlsx(results, ue, apv, offer_data)

    snap = {}
    for name, rows in results.items():
        s = {}
        for m in (3, 6, 12, 24, 36):
            r = rows[m - 1]
            s[m] = {k: round(r[k], 2) for k in ("paid", "free", "active", "new", "conv", "mrr", "mrr_usd", "gp", "gm", "opex", "ebitda", "net", "cum", "arpu", "usd", "cogs", "acq", "fixed", "bagkur")}
            s[m]["arr"] = round(r["mrr"] * 12, 0)
        y1 = rows[:12]
        s["y1"] = dict(revenue=sum(r["mrr"] for r in y1), cogs=sum(r["cogs"] for r in y1), gp=sum(r["gp"] for r in y1),
                       opex=sum(r["opex"] for r in y1), ebitda=sum(r["ebitda"] for r in y1), net=sum(r["net"] for r in y1),
                       min_cum=min(r["cum"] for r in y1), new_paid=sum(r["conv"] for r in y1),
                       acq=sum(r["acq"] for r in y1), mkt=sum(r["mkt"] for r in y1),
                       onboard=sum(r["onboard"] for r in y1), comm=sum(r["comm"] for r in y1),
                       fixed=sum(r["fixed"] for r in y1), bagkur=sum(r["bagkur"] for r in y1),
                       gw=sum(r["gw"] for r in y1), infra=sum(r["infra"] for r in y1),
                       support=sum(r["support"] for r in y1), einv=sum(r["einv"] for r in y1),
                       oneoff=sum(r["oneoff"] for r in y1))
        s["min_cum_36"] = min(r["cum"] for r in rows)
        s["month_min_cum"] = min(rows, key=lambda r: r["cum"])["label"]
        s["first_ebitda_positive"] = next((r["label"] for r in rows if r["ebitda"] > 0), "not within 36 months")
        s["first_ebitda_positive_nobk"] = next((r["label"] for r in no_bagkur[name] if r["ebitda"] > 0), "not within 36 months")
        s["min_cum_36_nobk"] = min(r["cum"] for r in no_bagkur[name])
        s["monthly"] = [{"label": r["label"], **{k: round(r[k], 1) for k in ("new", "conv", "free", "paid", "mrr", "mrr_usd", "cogs", "gp", "opex", "ebitda", "net", "cum")}} for r in rows[:12]]
        snap[name] = s
    out = dict(fixed_base=fixed_base_try(), unit=ue, annual=apv, scenarios=snap, founding_offer=offer_data)
    with open(OUT_JSON, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print(json.dumps(offer_data, ensure_ascii=False, indent=1))
    for name, s in snap.items():
        print("==", name, "first EBITDA+:", s["first_ebitda_positive"], "| no Bağ-Kur:", s["first_ebitda_positive_nobk"],
              "| min cum 36m:", round(s["min_cum_36"]), s["month_min_cum"], "| no BK:", round(s["min_cum_36_nobk"]))
        for m in (3, 6, 12, 24, 36):
            print(m, s[m])
        print("y1", {k: round(v) for k, v in s["y1"].items()})


if __name__ == "__main__":
    sys.exit(main())
