# Hopsira

**Hop! Sıran geldi.** QR-based order-ready calling for cafes and restaurants in Türkiye. The guest scans a QR at the counter, sits down, and their own phone calls them when the order is ready. No app, no pager hardware, no waiting at the counter.

Instagram: [@hopsira.tr](https://www.instagram.com/hopsira.tr/)

## What is in this repo

| Path | Contents |
|---|---|
| [docs/01-market-research.md](docs/01-market-research.md) | Reference businesses (Dorak, QRtake), Turkish market size, competitors, risks |
| [docs/02-business-model.md](docs/02-business-model.md) | Customer segments, value proposition, pricing, revenue streams, unit economics |
| [docs/03-product-plan.md](docs/03-product-plan.md) | Product flows, MVP scope, Hopsira-only features, architecture, roadmap |
| [docs/04-go-to-market.md](docs/04-go-to-market.md) | Positioning, launch plan, sales motion, Instagram plan |
| [docs/05-financial-plan.md](docs/05-financial-plan.md) | 12-month scenarios, costs, break-even |
| [docs/06-open-decisions.md](docs/06-open-decisions.md) | Decisions made and still open |
| [docs/08-master-brief.md](docs/08-master-brief.md) | Master brief for the full platform |
| [docs/09-discovery-report.md](docs/09-discovery-report.md) | Discovery report: research findings, conflicts, recommendations |
| [docs/research/](docs/research/) | Primary-source research: notifications, wallets, Türkiye POS rules, reference product |
| [docs/spec/](docs/spec/) | **Approved specification** (16 files) |
| [docs/STATUS.md](docs/STATUS.md) | Done, in progress, waiting, blocked, next |
| [brand/](brand/) | Logo masters, brand kit, logo reveal animation |

## One-paragraph summary

Self-service venues in Türkiye either shout order numbers or hand out pagers that get lost, run flat and run out at peak. Hopsira replaces both with the guest's own phone. It follows the model proven by Dorak in Jordan, uses the four-tier pricing published by QRtake (Free, Basic €19, Pro €49, Enterprise), and adds features aimed at the Turkish market: WhatsApp fallback alerts, a tourist-ready multi-language guest page, a waitlist ("sıra") mode for table restaurants, a TV number board, and integrations with the POS systems Turkish venues already use.

## Scope

Since December 2026 the plan covers a full restaurant platform: **Hopsira Çağrı** (the standalone order-calling product, first), **loyalty cards** (web card and Apple Wallet), **games** (Four in a Row first), and **Hopsira Kasa**, an own POS and kitchen display integrated with the venue's legal cash register (ÖKC). See [docs/spec/](docs/spec/).

## Status

Specification approved. No product code yet. Next: phase 0, a landing page with a live demo. Current state: [docs/STATUS.md](docs/STATUS.md).
