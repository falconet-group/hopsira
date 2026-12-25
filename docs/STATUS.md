# Hopsira status

Last updated: 21 December 2026.

## Done

- Business plan, market research, product plan, go-to-market, financial plan, open decisions (`docs/01`–`06`).
- Brand kit, one-word logo, write-on reveal (`brand/`).
- Master brief for the full platform (`docs/08-master-brief.md`).
- Hosting decided (D9, 18 December 2026): one shared system for all venues, starting on one Türkiye-based VPS with nightly backups at a second provider (spec 04 §10.1). Nothing rented yet.
- Discovery research with primary sources (`docs/research/`): notifications, wallets, Türkiye POS and fiscal rules, the reference product.
- Discovery report (`docs/09-discovery-report.md`).
- Founder decisions D1–D11 recorded in `docs/spec/01-product-requirements.md` §1.
- Specification, 16 files (`docs/spec/01`–`16`). **Approved by the founders on 16 December 2026.**
- Prices set: QRtake's converted to lira (Başlangıç 1,249 TL, Pro 2,699 TL per month + VAT).
- Four in a Row chosen as the headline game, built first in phase 3.
- Older documents marked as superseded where the spec replaces them; brand guidelines page updated to the one-word logo rule.
- GitHub CLI installed at `D:\Tools\GitHubCLI` (not signed in yet).
- **Phase 0 built and running locally** (16 December 2026):
  - Landing page in Turkish, with English, Arabic (right to left), Russian and German behind a language switcher.
  - Live "make your phone ring" demo: a real test order, a staff screen with Hazır, live updates to the guest phone, sound, vibration, screen kept awake, a full-screen Hazır alert.
  - Demo-request form with the KVKK notice and a consent version stored with each request.
  - WhatsApp button as a placeholder (no number yet).
  - KVKK, privacy, cookie and terms pages, marked as drafts for a lawyer.
  - Approved prices shown: Ücretsiz, Başlangıç 1,249 TL, Pro 2,699 TL per month + VAT, Kurumsal "Teklif ile".
  - Checks: 10 API tests and 10 Playwright browser tests pass. Lighthouse on a throttled phone: performance 92–98, accessibility 100 (`docs/testing/lighthouse-2026-12-16.md`).
  - Screenshots in `docs/testing/phase0-screenshots/`.
  - How to run it: `README.md`, "Run Hopsira on this PC".
- **Google review after Ready** (16 December 2026): "Geliyorum" on the Ready alert closes it and opens the venue's Google review page; the button is also on the thank-you screen. Spec G-14a.
- **Ad 02** (24 December 2026, founder): `brand/motion/ad-02/hopsira-ad-02-9x16.mp4`, 25 s, in the style of the intro film. One phone shows the whole visit with Hopsira's own brand and no KFC: number entry, waiting page, games list, a real roll of Snakes and Ladders, the Ready alert, then the stamp card going into the simulated Apple Wallet and "Ödülün hazır". Nothing hovers over the phone (25 December): buttons darken when pressed. "Order ready" and "reward ready" arrive as iPhone-style notification banners drawn in the film; the product does not send system notifications today (the open guest page rings and shows the Ready screen), so the banners are a simulation. The guest pages and the game are captures of the site running locally; the Wallet screens are captures of the landing page's simulation and are not labelled (same decision as below). Made for showing in person; not published. Notes and what is real: `brand/motion/ad-02/README.md`.
- **Ad 03** (25 December 2026, founder): `brand/motion/ad-03/`, a voice-over film in three cuts (Turkish 46 s, English 45 s, Egyptian Arabic 40 s; ElevenLabs voices; end card credit "Powered by TheFalconetGroup"). It opens on "Is my order ready?" over AI-generated café footage (Higgsfield), then shows the receipt printer, QR and number entry, wait time and games, "Ready", the ringing phone, the Google review button and "no buzzers, no crowd, no app". **Not to be published yet:** the printer scene shows orders arriving from the till printer on their own, which is not built (a simulation in the open cashier-panel pull request only; the founder chose to keep the line); no native speaker has checked the Turkish and Arabic voice-overs; the AI footage needs the platform's AI label. By the founder's instruction the screens in the film show order numbers only (no check code) and carry no "demo" or "test" wording (hidden at capture; the product still shows it). No music. Details in `brand/motion/ad-03/README.md`.
  - Later the same day (founder): the tablet in the film now shows the real cashier panel in dark mode (captured from the cashier-panel branch, pull request 2, with orders sent through its printer intake endpoint; no real till). The panel has no Arabic, so the Arabic cut shows the English panel. Post captions are in `captions.md`, and three reel covers (a sand timer on cream, a counter bell on orange, a guest buzzer on dark, continuing the Instagram grid's current row; the founder asked for an idea without a phone and made the photos on another platform) are in `covers/`.
- **The word "demo" is gone from the public site** (25 December 2026, founder: "remove anything that states DEMO or simulated from anything that will be publicly shared"). Menu: "Canlı dene" / "Try it live". Main button and form title: "Bize ulaş" / "Get in touch" (was "Demo iste" / "Request a demo"). The trial café is "Hopsira Kafe" (was "Demo Kafe"). The banners "This is a test order" and "This is a test venue" are removed from the guest and counter-QR pages. The KVKK, privacy and terms drafts say "contact form" and "live trial"; the consent wording changed, so the stored notice version is now `lead-notice-2026-12-25-draft-2`. All five languages. Still there: "test order" wording in the try-it section and its deletion notices, the "at a real venue…" notes under the review button, the `/demo/…` addresses and the `#demo` anchor.
- **Counter list in Arabic: the order number sits at the right** (25 December 2026): it was left of its own column on right-to-left pages (`CounterPanel.svelte`).
- **Five gold stars inside the Google review button** (25 December 2026, founder): on the thank-you screen and after "Geliyorum" (`ReviewStars.svelte`). Decoration only; the label is unchanged.
- **Wallet section scrolls through its steps, opening logo stays put** (25 December 2026, founder). The phone stays in view while scrolling walks through the six steps (it no longer plays by timer). On load the logo writes itself and fades where it stands instead of flying to the header.
- **Stamp card section removed from the landing page** (25 December 2026, founder). The Wallet section still shows the card, and the working card stays in the live demo.
- **Apple Wallet simulation on the landing page** (24 December 2026, founder): a new section after the stamp card plays the whole moment in a drawn iPhone: tap to add, the pass sheet, the card in the wallet, a stamp arriving (5/8 to 6/8), "Ödülün hazır" on the lock screen, and the back of the pass. Steps can be tapped and "Baştan oynat" replays it. The pass follows the store-card layout in `docs/spec/09` (logo, DAMGA field, stamp strip, ÖDÜL, KART KODU, QR). It is a simulation: no pass file, signing or Apple account exists. By the founders' decision it carries **no** "Yakında" or "Temsili görüntüdür" label, because they show it in person to café and restaurant owners. As the spec says, a single stamp updates the pass silently; only "reward ready" shows on the lock screen. Components: `landing/Wallet.svelte`, `showcase/WalletPass.svelte`.
- **KFC removed from the landing page** (24 December 2026, founder): every phone on the page now shows Hopsira's own logo and colours (`SHOWCASE_BRAND` is `HOPSIRA_BRAND` in `apps/web/src/lib/showcase.ts`). The example is "Bir Hopsira siparişi, baştan sona" in a café; the KFC wordmark file is deleted and the text key is `story` in all five languages. A browser test fails if "KFC" appears on the page. This replaces the KFC notes further down. The phone screens are still drawn in code (they follow the visitor's language and react to taps); they are not screenshots of the live guest page. The `@fontsource/barlow-condensed` package is no longer used and can be removed.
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
  - Landing layout (17 December 2026, founder): the platform cards section and the "what venues say" placeholder section are off the page (components `Platform.svelte`, `Voices.svelte`, `FeatureArt.svelte` are unused, kept in the code); the "Nereye gidiyoruz" closing section now follows the KFC story.
  - Pricing and demo texts (21 December 2026, founder): the staff-device counts are off the three plan cards, the note under the plans ("not on sale yet; limits are soft; Hopsira takes no payments") is removed, and so is the line "Test orders are deleted after 30 minutes" under the demo button. Test orders are still deleted after 30 minutes; the privacy drafts still say so.
  - Footer: "Powered by TheFalconetGroup" and an Instagram icon. The icon links to https://www.instagram.com/hopsira.tr/ and opens in a new tab.
  - Hover feedback on buttons, cards and footer links. Footer has page navigation. No social icons: Hopsira has no social accounts to link to yet.
  - Lighthouse after this change: landing pages 92 to 94 performance, 100 accessibility.
- **One QR on the counter, the guest types the order number** (19 December 2026, founder approved; on `main`, not pushed):
  - How to try it: on the landing page demo, "Tek QR ile dene" opens a counter screen for a throwaway test venue (deleted after 36 hours, `DEMO_VENUE_TTL_HOURS`).
  - Guest page `/v/{branch}` (spec 08 §1.1): "Sipariş numaranı gir", a large number field, "Takip et". Five languages, Arabic right to left; numbers and codes stay left to right.
  - Counter screen: "Yeni sipariş" gives the next free number of the business day (1 to 999, wraps to 1, skips numbers still open). Or the cashier types the number from the till receipt; a number that is still open is refused with "Bu numara açık". Then "Hazır" rings the guest and "Teslim edildi" closes the order. The list refreshes every 4 seconds.
  - The typed number opens the same waiting page as the order's own QR: status, Ready alert, games, stamp card. The order's own QR is still made for every order and shown on the counter screen right after "Yeni sipariş" (no typing).
  - Check code, a setting per branch (on by default in the demo): each order gets 2 characters ("42 · KM") that the guest types with the number. With the code the guest gets the full page.
  - **Without the code the guest gets a reduced page**: status, Ready alert and games, but no "Geliyorum" sent to staff and no stamp card, with the line "Tam takip için kasadaki QR'ı okut". This follows spec 03 §1.2 and spec 12 §5: anyone can guess a number from 1 to 999, so a number alone must not be able to take another guest's stamp. The request for this work asked for the full page after typing; that holds with the check code on. Founders to confirm (see below).
  - Protections: only today's open orders open a session. Messages for the rest: "Bu numarayı bulamadık. Fişteki numarayı kontrol et." (also for a wrong check code, so a guesser learns nothing), "Bu sipariş teslim edildi.", "Bu sipariş bugüne ait değil." Five wrong tries in a minute from one browser: a wait with a countdown. 30 tries a minute per address and 600 per branch. The business day ends at 05:00 Istanbul time. The stamp still comes only at "Teslim edildi".
  - Database: migration `0003_venue_typed_number` (test venue, business day, check code and number source on the order, a guest session per typed lookup; the database itself refuses two open orders with one number). Server: `apps/api/src/modules/venue`.
  - Checks: 79 rule, 52 server (9 new) and 41 browser tests (3 new) pass; `pnpm check` clean.
  - Not built, on purpose: real venues and staff sign-in (PIN, paired device: phase 1), so the counter is a test venue anyone can open; a printable poster of the counter QR; printing the check code on a ticket (the till receipt does not carry it, so with codes on the cashier shows or tells the 2 characters); venue name and logo on the guest page (it says "Demo Kafe"); a prep-time choice per order; live push to the counter screen (it polls).
  - AR/RU/DE wording needs the native check like the rest.
- **Working stamp card in the demo** (17 December 2026, merged into `main` and pushed on 18 December 2026):
  - On the guest order page the guest sees the approved Hopsira card (`LoyaltyCard.svelte`, unchanged look). One tap on "Kartımı başlat" starts it; a returning phone sees its card with no tap.
  - One stamp per order, given only when staff mark the order "Teslim edildi" (Delivered), not at Ready (founder decision, 18 December 2026). The server adds it in the same database step that marks the order delivered. The database refuses a second stamp for the same order, so refresh, reconnect or a second phone add nothing. A card started after delivery still gets that order's stamp. An order that staff never mark delivered gives no stamp.
  - The newest stamp pops in and keeps a soft ring, as on the design. Full card: "Ödülün hazır!" on the phone; the staff demo screen shows the card (for example 7/8) and, when full, "Ödül verildi". After that the card starts again; a stamp earned while a reward waits carries over.
  - How the phone is recognised: a random card number in a cookie that the server sets and page scripts cannot read. No name, phone or e-mail. Only a hash of the number is stored. Clearing the browser's cookies, private browsing, or another browser or phone means a new empty card; the old stamps cannot be recovered (there is nothing to prove whose they were). A cookie was chosen over browser storage because iPhone Safari wipes script storage after 7 days without a visit; this still needs a check on a real iPhone.
  - "Kartımı sil" on the guest page deletes the card and its stamps at once. A card nobody opens for 60 days is deleted with its stamps (founder decision, 18 December 2026; `LOYALTY_INACTIVE_DAYS`). The cookie on the phone lasts the same 60 days and every visit renews both.
  - Venue settings: number of stamps (2 to 30) and the reward line. Demo defaults: 8 and "8. damgada içeceğin bizden" (`DEMO_LOYALTY_STAMPS`, `DEMO_LOYALTY_REWARD` in `.env.example`); stored in a `loyalty_program` row per venue, ready for a settings screen later.
  - Database: migration `0002_loyalty` (programme, card, stamp ledger, order link), following spec 05 §3.5. Server: `apps/api/src/modules/loyalty`.
  - Texts in five languages; Arabic right to left. AR/RU/DE wording needs the native check like the rest.
  - Landing page: the "design example" note is gone; the section links to the live demo. The loyalty platform card is **not** marked "Bugün hazır", because its text also promises Apple Wallet, which is not built.
  - Checks: 79 rule, 43 server (15 new) and 38 browser tests (4 new) pass; `pnpm check` clean. Screenshots: `docs/testing/loyalty-screenshots/`.
  - Not built, on purpose: Apple Wallet and Google Wallet passes (need paid developer accounts, spec 09 §4), the 6-character card code and cashier scan, reversing a stamp on refund, the "one stamp per card per 10 minutes" abuse limit (it would block trying the demo), a venue settings screen.
  - Against the spec: the stamp at delivery matches spec 09 §2 (at Completed). Spec 12 §7 and spec 05 said 24 months for unused cards; both lines now say 60 days.
- **Cashier panel for a real cafe** at `/kasa/{slug}` (`docs/cashier-panel.md`): sign-in with the cafe link and a 6-digit PIN; add an order by hand; all running orders live on every open panel; "+5 dk", "Süre ayarla", "Sipariş hazır", "Tekrar çal" (ring the guest again) and "Teslim edildi"; today's total, which starts again at 04:00 Istanbul, with each day's total saved; a monthly report by e-mail to the owner and Hopsira, also as CSV in the panel.
  - Orders from the till printer: the intake endpoint and a receipt simulator are built. **The link to a real POS or printer is not built or proven**: the agent for the till PC does not exist yet.
  - Monthly report mail: written to `.data/outbox` until an SMTP account is set. No real mail has been sent.
  - Founder changes, 25 December 2026: the order number is digits only everywhere; the note field is gone from "Yeni sipariş" (number and ready time only); the panel has a TR / EN switch and a light / dark switch, kept per device.
  - Cafes are created by Hopsira with `scripts/cafe.mjs`; there is no owner dashboard.
  - Checks: 64 server tests pass (12 new), `pnpm check` clean, the panel and the guest side were tried by hand in the browser. No browser test (Playwright) for the panel yet.
  - Open points: `docs/cashier-panel.md` §7.

## In progress

- Phase 0 real-phone test: the founders run `docs/testing/phase0-real-device-checklist.md` on an iPhone and an Android phone.

## Waiting on the founders

- Sign in to GitHub CLI (`gh auth login`) if Claude should open pull requests.
- Approval to push the local commits to GitHub.
- Ask a mali müşavir Q1 (is Çağrı outside VUK 483?) and the questions in `docs/research/research-turkiye-pos.md` §9. Needed before selling Çağrı.
- Start talks with ÖKC vendors (Pavo, Beko/Token, Hugin, PAX, Ingenico). Needed before Kasa.
- Domain choice (D14). Needed before the landing page goes public.
- Pick a Türkiye-based VPS provider and say yes to renting it and the off-site backup storage (D9 is decided: one shared system, one VPS to start). Needed before the landing page goes public.
- **Apple Wallet wording before publishing.** The Wallet section is an unlabelled simulation of a feature that is not built. Before the site or any ad with it is published, look at the wording again (label it, or build the pass first), and check the "Apple Wallet" name and the drawn "Apple Wallet’a ekle" button against Apple's guidelines (Apple asks for its official "Add to Apple Wallet" badge and has rules on using the name). The QR on the pass is a drawing, not a working code.
- **KFC material that is left.** The website no longer needs KFC's permission. What remains: the two earlier ad cuts with KFC screens (`brand/motion/ad-01/hopsira-ad-01-kfc-9x16.mp4` and its scripts and captures, never committed or published) and the KFC wordmark file and texts in the git history, which is already on GitHub. Do not publish the KFC ad cuts without KFC's written permission. Say if the history should be cleaned too.
- Confirm the exact spelling and any link for "TheFalconetGroup" in the footer.
- Decide whether the brand kit moves to dark navy too, or only the website.
- **Counter QR decisions:**
  - Check code on or off as the default for a venue? On: the guest types number + 2 characters and gets the full page with the stamp card, but the cashier must show or tell the 2 characters (the till receipt does not have them). Off: the number alone is enough, but the guest only watches and is rung; no "Geliyorum", no stamp card.
  - Or accept the risk and give the full page for a number alone? Then anyone who guesses a number could start a card on another guest's order and take its stamp. Not recommended.
- **Stamp card decisions** (the card works in the demo with the defaults below):
  - The rule: how many stamps (now 8) and what the reward is (now "your drink is on us at the 8th stamp"). Both are placeholder wording.
  - Is the reward handed over on the visit that fills the card, or on the next one? The text can be read both ways.
  - One tap to start the card (now), or a card for every guest automatically? One tap is the safer reading of KVKK and keeps the cookie "asked for by the guest".
  - The loyalty platform card and the Pro plan text mention Apple Wallet. Reword them, or keep them unmarked until Wallet exists?
  - For the lawyer (KVKK): (1) is a random card number with visit times personal data here, and on which legal basis (the spec assumes "contract, terms shown at creation"); (2) the cookie draft says "This site sets no cookies" and the privacy and KVKK drafts say the demo keeps nothing after 30 minutes: all three need a line about the stamp card cookie and stamps (not changed, drafts are the lawyer's); (3) is the one sentence under "Kartımı başlat" enough notice, or must it link to the KVKK text; (4) retention: the founder chose 60 days without a visit; confirm the texts say so; (5) for real venues the venue is the data controller and Hopsira the processor: the venue contract must say so; (6) one card per venue, never one Hopsira-wide card, so guests cannot be followed across venues.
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
