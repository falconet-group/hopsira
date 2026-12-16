# Build prompt: Hopsira website and QR order-calling system

> **Superseded.** Replaced by [`08-master-brief.md`](08-master-brief.md) and the approved specification in [`spec/`](spec/). Kept for history.

Paste everything below the line into a new Claude Code session opened in `D:\hopsira`.

---

You are building **Hopsira**: a QR order-ready calling system for cafes and restaurants in Türkiye, plus its marketing website. A guest orders at the counter, scans a QR code, and their own phone rings when the order is ready. No app, no pager hardware.

## Where everything lives

- Work only in `D:\hopsira` (private repo `falconet-group/hopsira`, branch `main`). All code, docs, assets and decisions go in this repo. Nothing important stays only in the chat.
- Put the product in `app/` (or the structure you propose in step 2). Do not move or rewrite `docs/`, `brand/` or `scripts/`.
- Commit in small, working steps with clear messages. No `Co-Authored-By` trailer. The repo has no git identity set: commit with `-c user.name` and `-c user.email` copied from the last commit. Never commit secrets or `.env` files; add `.env.example` instead.
- Ask me before pushing the first time, before deploying anywhere, before creating any account or paid service, and before buying a domain.
- The C: drive is full. Keep caches, downloads and node_modules-heavy tooling on D:.

## Read these first

1. `README.md`
2. `docs/03-product-plan.md` (flows, alert reliability layers, MVP scope, architecture) — this is the spec
3. `docs/02-business-model.md` (plans and limits: Ücretsiz, Başlangıç, Pro, Kurumsal)
4. `docs/01-market-research.md` and `docs/04-go-to-market.md` (positioning, competitors, constraints: KVKK, İYS, Google review rules)
5. `docs/06-open-decisions.md` (things I have not decided yet)
6. `brand/README.md`, `brand/kit/tokens.json`, `brand/kit/brand-guidelines.html`

Brand rules that are fixed:
- Primary logo is one word: the custom hopping **h** is the first letter of `hopsira`. Use `brand/logo/hopsira-logo-*.svg`. Never place a separate h icon next to a full "hopsira" word. The h symbol alone (`hopsira-mark-*.svg`, app icons, favicons) is for small square uses only.
- Colours: Ink `#111111`, Hop Orange `#FF5A20`, White `#FFFFFF`, Paper `#F7F6F2`, Stone `#E9E6DF`, Grey `#6B6B66`, Orange Dark `#C93C0B` (for orange text on white). Typeface: Manrope (`brand/fonts/`).
- Voice: short, warm, Turkish first. Lines in use: "Hop! Sıran geldi.", "Sen otur, telefonun seni çağırsın.", "Uygulama yok · Cihaz yok · Bekleme yok".
- The logo reveal video is `brand/motion/hopsira-wordmark-reveal-16x9-1080p.mp4` if you want it on the site.

## Inspiration

Study https://dorakjo.com/ for how a product like this is explained and sold: page structure, the order of sections, how the guest and staff flows are shown, how pricing and WhatsApp contact are presented. Take the structure and the clarity. Do not copy its text, images, layout pixel for pixel, or brand. Hopsira must look like Hopsira.

## What to build

### A. Marketing website (Turkish first, English second)
- Home: what it is in one line, a live or animated demo of the phone ringing, how it works in 3 steps, who it is for, features, pricing, FAQ, contact.
- Pricing page from `docs/02-business-model.md`. Prices and currency are an open decision: ask me.
- "Try it now" demo: a visitor scans or taps, gets a number, and presses a button that makes their own phone ring. No sign-up.
- Sign-up / "Ücretsiz başla" flow into the product, WhatsApp contact button, legal pages (KVKK aydınlatma metni, gizlilik, çerez, kullanım koşulları) as clearly marked drafts for a lawyer to review.
- Fast on a cheap Android phone on mobile data, good SEO basics, accessible, works without the video loading.

### B. The QR system (the product)
Build the MVP in `docs/03-product-plan.md` section 3.4, in this order:
1. **Guest page** (no app, no sign-up): scan the venue QR, enter the order number (mode A), see status and estimated wait, get the Ready alert with sound, vibration, screen wake lock and a full-screen "Hop! Sıran geldi" card, then a Google review button after pickup. Turkish and English from day one, structured so more languages are easy to add.
2. **Staff screen**: pair a device with a short code, see open orders as large tiles, one tap Ready, second tap Collected, see which guests are following on their phone and who has not acknowledged after 60 seconds.
3. **Owner dashboard**: venue sign-up, one location, branding (logo, colour), printable QR poster and table card generated from our brand templates, basic numbers (orders today, average preparation time, scan count), plan limits (orders per day, devices) with a manual upgrade path.
4. **Alert reliability**: real-time channel with reconnect, web push on Android and desktop, clear on-screen guidance on iPhone (keep the page open; web push there only works for home-screen sites), staff fallback. Treat "the phone did not ring" as the most serious bug in the product and test it on real devices.
5. **Admin** for us: list venues, plans, usage, and switch a venue's plan by hand.

Leave clean seams, but do not build yet unless I say so: staff-issued numbers (mode B), POS receipt QR (mode C), WhatsApp/SMS alerts, waitlist "sıra" mode, TV number board, stamp card, multi-branch, online payments and e-invoicing.

## How to work

**Step 1. Ask before you build.** After reading the files above and looking at the Dorak site, ask me your questions in grouped rounds (use the question tool, a few at a time, with your recommended answer first). Do not guess at these:
- Domain and where to host (and whether I already own a domain).
- Lira or euro pricing, exact prices, whether to show an annual plan, and what the free plan includes.
- Tech stack. Propose one with reasons; the product plan suggests a PWA, a TypeScript API, Postgres, WebSocket or SSE, and Web Push.
- Sign-in method for owners and staff (email link, phone OTP, Google).
- How I want to take payment at launch (manual bank transfer / invoice, or a Turkish payment provider such as iyzico or PayTR).
- Company name and details for the legal pages and footer, contact phone, WhatsApp number, e-mail, Instagram (@hopsira.tr).
- First city and first pilot venues, if any, so the copy and demo can be specific.
- Which languages after Turkish and English.
- Whether order numbers are typed by the guest, issued by staff, or both at launch.
- Anything in `docs/06-open-decisions.md` that blocks your work.

Then offer me a short list of **extra options I could add**, each with what it costs in time and complexity, so I can say yes or no. For example: custom alert sound per venue, guest name instead of number, estimated wait time from history, "order delayed" message, multiple pickup counters, allergy or note field, dark mode staff screen, kiosk mode, QR per table, venue-branded guest page, analytics for us, referral codes, a status page.

**Step 2. Plan.** Write the architecture, data model, routes, folder layout and a milestone list to `docs/08-build-plan.md`, with my answers from step 1 recorded in `docs/06-open-decisions.md`. Show me the plan and wait for my go-ahead.

**Step 3. Build in milestones.** One working slice at a time: guest page plus staff screen ringing a real phone first, then the dashboard, then the website, then admin. After each milestone: run the tests, run it locally, show me proof (screenshots or a short recording), commit, and tell me what is not done.

**Step 4. Verify like it matters.** Automated tests for the order state machine, plan limits, pairing codes and the alert channel. Manual check of the full guest flow on a phone-sized screen in both languages. Check tenant isolation (one venue can never see another's orders), rate limits on the public guest endpoints, and that no personal data is collected beyond what the plan says.

## Rules

- Mobile first. Most guests and most staff will be on phones.
- Collect as little personal data as possible. The MVP guest flow needs no name, phone number or account. Anything that does (WhatsApp alerts later) needs explicit consent and a KVKK note.
- The Google review button is shown to every guest equally. No filtering by rating (Google forbids review gating).
- Do not invent customers, testimonials, numbers or logos for the website. Use honest placeholders marked as such, or leave the section out.
- Keep files under 500 lines, validate input at every boundary, and keep secrets out of the repo.
- When something is my decision, ask. When it is a normal engineering choice, choose, say what you chose, and keep going.
