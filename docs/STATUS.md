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
- **Google review after Ready** (16 December 2026): "Geliyorum" on the Ready alert closes it and opens the venue's Google review page; the button is also on the thank-you screen. Spec G-14a.
- **Landing page redesign** (16 December 2026), in the style of the founders' reference video:
  - White rounded cards with thin circles, headlines that draw themselves in, a tilted highlighted word with pulsing rings, cards that rise in on scroll, a counting number, a big footer wordmark.
  - Colours: Hop Orange with dark navy instead of black, and cool greys (`packages/ui/src/tokens.css`). The brand kit in `brand/` still says black ink.
  - An iPhone drawn in code shows the guest screen as a venue would brand it: order number chip, ring, countdown, "Hazır olunca haber ver", games, and the Ready alert.
  - Example scenario "Bir KFC siparişi, baştan sona": four steps; tapping a step changes the phone. While a game is open the buzzer stays as a chip in the top right corner.
  - The example venue is set in one file, `apps/web/src/lib/showcase.ts`. Its red, white, black and stripes follow the KFC brand board the founders supplied. KFC appears as a name in red text only; no logo artwork.
  - Screenshots: `docs/testing/redesign-screenshots/`. Lighthouse on the three landing pages after the redesign: performance 96 to 97, accessibility 100.
  - Games on the page are an illustration and carry a "Yakında" badge. The playable game is phase 3.
- **Landing page motion** (16 December 2026), after the founders said the page felt static:
  - Opening: the Hopsira logo writes itself on (same order as `brand/motion`, about twice as fast), then flies to the header. Built from the logo SVG by `scripts/split_logo_letters.py`; no video file is loaded.
  - The hero is now "Hopsira'ya hoş geldin"; the promise sits under it. Its parts arrive one after another.
  - Gliding wheel scroll (the `lenis` package), sections that grow into place as you scroll, the next section sliding over the hero.
  - The KFC story pins to the screen: scrolling walks through the four steps and the phone changes.
  - Phone screens use a heavy condensed face (Barlow Condensed, open licence) in KFC's style. KFC's own typeface is licensed, so it is not used. The KFC wordmark sits top left of every phone screen. The file was downloaded from Wikimedia Commons at the founders' request (`apps/web/static/brands/README.md`); replace it with KFC's own file when they supply it.
  - With "reduce motion" switched on in the device, all motion is off and the page is still.
- **Landing page, platform story** (16 December 2026), from the founders' motion brief (`docs/design/landing-motion.md`):
  - Dark navy frame around the page; fluid layout checked from 320 px to 1920 px with no sideways scroll.
  - Eight platform cards with moving pictures. Order tracking and the Ready alert say "Bugün hazır"; till, kitchen display, loyalty card, rewards, reports and games say "Yakında". This replaces the old "Sırada ne var" list.
  - Closing statement "Restoranın. Tek akıllı sistem." with a call to action.
  - Testimonials section with three marked placeholders. There are no customers yet, so no reviews are shown.
  - Hero: a photo of a hand holding a phone, with the live guest screen laid over the phone's display. The photo was generated with Higgsfield after the founders approved it (`apps/web/static/img/README.md`). It is cut out of its backdrop (`scripts/prep_hand_photo.py`), with a glass reflection and a light line on the metal edge drawn over it. No shadow behind the hand (founders' request).
  - The hero phone shows Hopsira's own logo and colours (`HOPSIRA_BRAND` in `apps/web/src/lib/showcase.ts`). KFC stays as the example in the story section and the feature cards.
  - Example story: a generated, brand-free restaurant photo above the steps (`story-scene.webp`, Higgsfield, approved 16 December 2026).
  - Headline: the word Hopsira is the real logo file; the text stays for screen readers.
  - The page fills the screen (content up to 1760 px wide) and the navy frame is fixed to the window, so all four corners stay curved while scrolling. A thin orange line along the top shows scroll progress.
  - A soft round cursor replaces the arrow on mouse devices, as in the reference; it swells over links and buttons and steps aside in form fields. Touch screens are unchanged.
  - More motion: rings spreading from the hero phone, phone and tiles drifting with the pointer, a moving band of the three promises, feature cards leaning towards the pointer, a ring on button hover, a breathing ring on the phone badge.
  - Reduced motion: on 16 December 2026 the founders decided the site animates for everyone, so it no longer calms down when a device asks for reduced motion (Windows "Show animations" off, for example). The Ready takeover on the order page keeps its own calm version. To reverse it: `reduced()` in `apps/web/src/lib/motion.ts` and `scroll.ts`, and the `prefers-reduced-motion` blocks removed in that commit. This is an accessibility trade-off to review before launch.
  - Speed with motion on for everyone (Lighthouse phone, 16 December 2026): landing pages 73 to 79, accessibility 100 (81 to 87 after the orange heading lines were removed; single runs vary by 10 points or more). The opening logo animation and the size of the first render cost the most. Lazy rendering of lower sections (`content-visibility`) raised it to 83 to 87 but broke clicks in the browser tests, so it was removed.
  - Page review (16 December 2026): the orange line that led every heading now appears only on the hero headline, and the footer logo just rises in. The demo and questions sections are centred, since they sat half-empty once the page went full width.
  - The games card in the platform section shows real screenshots of the six games built (2048 included) on the games branch (`apps/web/static/img/games/README.md`). The games themselves are not in `main` yet, so the card still says "Yakında". Step 3 of the KFC story shows the real Four in a Row screenshot too (17 December 2026); the board is in Hopsira colours, not KFC red, because that is how the game looks today. The benefits grid has a sixth, wide tile with the six real game screenshots (2048 included), marked "Yakında" and reusing the platform card's wording.
  - Founder edits (17 December 2026): games tile first in the benefits grid and no longer marked "Yakında" (also on the platform card and story step 3); the 5 languages tile removed; "0 pagers" now reads "0 buzzers needed" in all five languages; questions moved to their own page (`/faq`, `/en/faq`, ...); the "example scenario" label and the platform lead sentence removed; Hopsira Kasa (POS) and the kitchen display removed from the platform cards and the closing text (founders will not build them); the guest order page footer shows the Hopsira logo and "Powered by TheFalconetGroup".
  - Open: the games are marked as built on the landing page, but they reach `main` only when the games pull request is merged. Made-up reviews were requested and not added; the three review cards are still marked placeholders. The new wording in AR/RU/DE needs a native check.
  - Games pull request merged into `main` (17 December 2026, merge commit a02f09d): all eight games are on the guest order page. Combined with the founder edits: 79 rule, 28 server and 34 browser tests pass.
  - Loyalty card, design only (17 December 2026): a Hopsira-branded stamp card (navy card, orange h stamps, 5 of 8, gift on the last slot) in its own landing section after the platform cards, large and inside a phone. Marked "Yakında" and labelled a design example; nothing is stored. The reward line ("8. damgada içeceğin bizden") is example wording. The working version is not built.
  - "Yakında" badges removed from the landing page at the founder's request (17 December 2026). Built parts still say "Bugün hazır"; loyalty, rewards and reports carry no badge although they are not built. The loyalty section still says it is a design example.
  - Footer: "Powered by TheFalconetGroup" and an Instagram icon. The icon links to https://www.instagram.com/hopsira.tr/ and opens in a new tab.
  - Hover feedback on buttons, cards and footer links. Footer has page navigation. No social icons: Hopsira has no social accounts to link to yet.
  - Lighthouse after this change: landing pages 92 to 94 performance, 100 accessibility.

## In progress

- Phase 0 real-phone test: the founders run `docs/testing/phase0-real-device-checklist.md` on an iPhone and an Android phone.

## Waiting on the founders

- Sign in to GitHub CLI (`gh auth login`) if Claude should open pull requests.
- Approval to push the local commits to GitHub.
- Ask a mali müşavir Q1 (is Çağrı outside VUK 483?) and the questions in `docs/research/research-turkiye-pos.md` §9. Needed before selling Çağrı.
- Start talks with ÖKC vendors (Pavo, Beko/Token, Hugin, PAX, Ingenico). Needed before Kasa.
- Domain and hosting decision (D9). Needed before the landing page goes public.
- **KFC on the website.** The page uses KFC's name as an example scenario. Before the site goes public:
  - KFC's written permission to use its name and logo (normally a clause in the contract).
  - The official logo file from KFC's brand kit, to replace the red text.
  - Until both exist, keep the site private, or change the example venue in `apps/web/src/lib/showcase.ts`.
- Confirm the exact spelling and any link for "TheFalconetGroup" in the footer.
- Decide whether the brand kit moves to dark navy too, or only the website.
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
