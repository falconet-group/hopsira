# Hopsira status

Last updated: 16 December 2026.

## Done

- Business plan, market research, product plan, go-to-market, financial plan, open decisions (`docs/01`–`06`).
- Brand kit, one-word logo, write-on reveal (`brand/`).
- Master brief for the full platform (`docs/08-master-brief.md`).
- Discovery research with primary sources (`docs/research/`): notifications, wallets, Türkiye POS and fiscal rules, the reference product.
- Discovery report (`docs/09-discovery-report.md`).
- Founder decisions D1–D11 recorded in `docs/spec/01-product-requirements.md` §1.
- Specification, 16 files (`docs/spec/01`–`16`). **Approved by the founders on 16 December 2026.**
- Prices set: QRtake's converted to lira (Başlangıç 1,049 TL, Pro 2,699 TL per month + VAT).
- Four in a Row chosen as the headline game, built first in phase 3.
- Older documents marked as superseded where the spec replaces them; brand guidelines page updated to the one-word logo rule.
- GitHub CLI installed at `D:\Tools\GitHubCLI` (not signed in yet).
- **Phase 0 built and running locally** (16 December 2026):
  - Landing page in Turkish, with English, Arabic (right to left), Russian and German behind a language switcher.
  - Live "make your phone ring" demo: a real test order, a staff screen with Hazır, live updates to the guest phone, sound, vibration, screen kept awake, a full-screen Hazır alert.
  - Demo-request form with the KVKK notice and a consent version stored with each request.
  - WhatsApp button as a placeholder (no number yet).
  - KVKK, privacy, cookie and terms pages, marked as drafts for a lawyer.
  - Approved prices shown: Ücretsiz, Başlangıç 1,049 TL, Pro 2,699 TL per month + VAT, Kurumsal "Teklif ile".
  - Checks: 10 API tests and 10 Playwright browser tests pass. Lighthouse on a throttled phone: performance 92–98, accessibility 100 (`docs/testing/lighthouse-2026-12-16.md`).
  - Screenshots in `docs/testing/phase0-screenshots/`.
  - How to run it: `README.md`, "Run Hopsira on this PC".

## In progress

- Phase 0 real-phone test: the founders run `docs/testing/phase0-real-device-checklist.md` on an iPhone and an Android phone.

## Waiting on the founders

- Sign in to GitHub CLI (`gh auth login`) if Claude should open pull requests.
- Approval to push the local commits to GitHub.
- Ask a mali müşavir Q1 (is Çağrı outside VUK 483?) and the questions in `docs/research/research-turkiye-pos.md` §9. Needed before selling Çağrı.
- Start talks with ÖKC vendors (Pavo, Beko/Token, Hugin, PAX, Ingenico). Needed before Kasa.
- Domain and hosting decision (D9). Needed before the landing page goes public.
- Phase 0 inputs:
  - The WhatsApp Business number for the contact button.
  - Company name, address and MERSİS number for the footer and the legal pages.
  - A lawyer to review the KVKK, privacy, cookie and terms drafts.
  - Native speakers to review the Arabic, Russian and German text (marked "needs review").
  - The signature "ready" sound (ElevenLabs quote). A simple two-tone chime stands in for now.
  - Yes or no to a free HTTPS tunnel (Cloudflare) for the full real-phone test. Without it, the phone test works over home Wi-Fi but cannot keep the screen awake.
  - Docker Desktop is not installed. The app uses a built-in Postgres (PGlite) on D: instead. Installing Docker needs space on C:; your call, not needed for phase 0.

## Blocked

- Kasa for real venues: blocked on an ÖKC vendor integration and the müşavir's opinion.

## Next

1. Phase 0 real-phone results; fix anything they turn up.
2. Phase 1: foundation. Still to build there: Redis for live updates across servers, Web Push for the lock screen, an Arabic font subset (Arabic now uses the phone's own font).
