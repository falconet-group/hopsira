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
| [apps/web](apps/web) | Website: landing page, ring demo, legal drafts (SvelteKit) |
| [apps/api](apps/api) | Server: demo orders, live updates, demo requests (Fastify) |
| [packages/](packages/) | Shared code: languages, design tokens, data contracts, database, live-update client |
| [docs/testing/](docs/testing/) | Real-phone checklist, Lighthouse results, screenshots |

## One-paragraph summary

Self-service venues in Türkiye either shout order numbers or hand out pagers that get lost, run flat and run out at peak. Hopsira replaces both with the guest's own phone. It follows the model proven by Dorak in Jordan, uses the four-tier pricing published by QRtake (Free, Basic €19, Pro €49, Enterprise), and adds features aimed at the Turkish market: WhatsApp fallback alerts, a tourist-ready multi-language guest page, a waitlist ("sıra") mode for table restaurants, a TV number board, and integrations with the POS systems Turkish venues already use.

## Scope

Since December 2026 the plan covers a full restaurant platform: **Hopsira Çağrı** (the standalone order-calling product, first), **loyalty cards** (web card and Apple Wallet), **games** (Four in a Row first), and **Hopsira Kasa**, an own POS and kitchen display integrated with the venue's legal cash register (ÖKC). See [docs/spec/](docs/spec/).

## Status

Specification approved. Phase 0 (landing page with the live ring demo) runs locally and is not deployed. Current state: [docs/STATUS.md](docs/STATUS.md).

## Run Hopsira on this PC

You need Node 24 and pnpm 9. On this PC pnpm lives in `D:\Tools\pnpm\node_modules\.bin`, and its store and caches are set to D: in `.npmrc`. No Docker needed: when `DATABASE_URL` is empty the server uses a built-in Postgres (PGlite) stored in `.data/`.

1. Copy `.env.example` to `.env`. The defaults work as they are.
2. `pnpm install`
3. `pnpm dev` starts the server on port 3001 and the website on http://localhost:3000.
4. To try it like production: `pnpm build`, then `pnpm start`.

Checks:

- `pnpm test` runs the server tests.
- `pnpm check` type-checks everything.
- `pnpm e2e` runs the browser tests in your installed Chrome.
- `pnpm lighthouse` measures phone speed and accessibility (needs `pnpm build` and `pnpm start` running).
- `node scripts/screenshots.mjs` retakes the screenshots in `docs/testing/phase0-screenshots/` (also needs `pnpm start` running).

To test the ring on a real phone, follow [docs/testing/phase0-real-device-checklist.md](docs/testing/phase0-real-device-checklist.md).
