# Competitor teardown: Dorak (dorakjo.com)

Researched 2026-12-15/16 for Hopsira (QR "replace the restaurant buzzer", Türkiye launch).

## Pages read

| URL | Status | Notes |
|---|---|---|
| https://dorakjo.com/ | 200, read | Single long landing page, Arabic (Jordanian dialect), RTL. Pricing, how it works, why, FAQ and video are anchors on this page (#how, #why, #price, #faq, #video), not separate pages. |
| https://dorakjo.com/demo | 200, read | Live interactive demo (staff tablet + customer phone in iframes). Not linked from the landing nav. |
| https://dorakjo.com/privacy | 200, read | Privacy policy, Arabic plus English on the same page, last updated 29 Oct 2026. Most revealing page for the real feature set. |
| https://dorakjo.com/link | 200, read | Staff-device pairing form (linking code + device name). Did not submit. |
| https://dorakjo.com/staff | 200, read (HTML/JS only, no login) | Staff "orders screen" PWA shell. Shows "this device isn't linked" when unpaired. |
| https://dorakjo.com/dashboard | 200, login screen only | Owner reports dashboard ("your restaurant's board"); tabs visible in markup: Home, Orders, Numbers, Loyalty. |
| https://dorakjo.com/admin | 200, login screen only | Internal Dorak operator panel (username, password, TOTP). Shows they track shops, payments, renewals by hand. |
| https://dorakjo.com/manifest.webmanifest, /sw.js | 200, read | Staff PWA manifest; service worker that handles Web Push "order ready". |
| Public JS: /js/landing.js, /js/demo.js, /js/order-view.js, /js/staff.js (grep only) | 200 | Read to confirm guest-flow and notification behaviour. Code comments are in Arabic. |
| https://dorakjo.com/en, /tr, /sitemap.xml, /robots.txt, /track, /o, /t, /order | 404 | No language-variant URLs exist; languages are switched in-app, not by URL. |
| https://dorakjo.com/s/demo | 404 | Shop pages are /s/{slug}; no public sample shop. |

I did not call the demo's backend myself, sign up, submit the link form, or log in. I did not watch the video (/video/dorak.mp4).

---

## 1. Positioning and promise

- **Category:** a digital replacement for restaurant and café pagers (buzzers). The guest's own phone becomes the pager.
- **One-line promise (paraphrased):** the customer sits down and their phone calls them when the order is ready. No devices to hand out, no app to install.
- **Target customer:** owners of quick-service restaurants and cafés in Jordan (fried chicken/wings, burgers, coffee). Partner logos are local chains (Buffalo Wings with 4 branches, Kayzer, Selected, Berlin). Code shows a second vertical: a "queue without time" mode for game lounges (PlayStation/billiard-style venues) where the guest is told "your turn" instead of "your order".
- **Tone:** very colloquial Jordanian Arabic, warm and direct. It reads like a local founder talking, not a SaaS brand.

## 2. Landing page structure (top to bottom)

1. **Animated intro** (about 6 s, skippable, shown once per session): a phone shows order 112 counting down, then flipping to "ready". The pitch is told visually before any copy.
2. **Sticky header:** logo, anchors (How it works, Why Dorak, Prices, Questions), and a WhatsApp "talk to us" button.
3. **Hero:** headline (promise above), a sub-paragraph describing scan → auto-open → countdown → phone rings, and two CTAs: **WhatsApp us** (primary) and **See how it works** (secondary). A line under them says the first month is free with no contract. Next to it, an animated phone loops a real-looking ticket (number, ring countdown, "being prepared" → "ready, come to the counter"). A scrolling ticker shows "No. 101 ready, No. 102 ready…".
4. **Partner logo strip** ("success partners"): 4 logos, with Buffalo Wings' 4 branches named.
5. **Scroll-driven phone story:** a sticky phone mockup changes screens as you scroll through the steps.
6. **How it works (#how):** 4 steps: scan, watch the timer, phone rings, rate on Google.
7. **Video (#video):** a demo under a minute, with three bullets (no app, no devices, Google review after pickup).
8. **Pager vs. Dorak (#why):** two-column comparison. Pagers get lost, break, need charging, hide the wait time and run out at rush hour. Dorak has nothing to lose or charge, shows the wait and covers every guest.
9. **Your brand on the customer page:** each venue gets its own logo, colours, animated wait graphic and custom "ready" screen. 8 screenshots (wait + ready for each of the 4 partners). This is strong visual proof.
10. **Language card:** Arabic, English, Türkçe. The guest picks on their order page, and the cashier screen can switch too.
11. **For owners:** "we install and test it, you do nothing", same-day setup, staff need only one "ready" button, more Google reviews, no limits on orders, customers or staff devices.
12. **Dashboard preview:** sample stats for Buffalo Wings across 4 branches.
13. **Pricing (#price):** two cards (see section 5), each with a "start your free month" CTA.
14. **FAQ (#faq):** about 7 questions (app? POS? hardware? how is the guest alerted? guests without phones? payment?).
15. **Final CTA band:** "ready to drop the pager?" with WhatsApp + watch the video.
16. **Contact:** WhatsApp number, Gmail address, Instagram @dorak.jo.
17. **Footer:** anchors, "link a staff device" (/link), privacy, replay the intro, and legal line (registered sole-proprietor trading name, commercial register number, Amman).

**CTA:** every conversion CTA is a **WhatsApp chat with a prefilled message** ("Hi, I want to try Dorak for my shop"). There is no self-serve signup, no form and no checkout. CTAs appear in the header, hero, two pricing cards and final band (about 5 placements, plus a sticky bottom button on mobile according to landing.js). The secondary CTA is always "see how it works / watch the video". /demo exists but is **not linked** from the landing page I fetched.

**Proof used:** 4 local brand logos with named branches, 8 real branded screenshots, and a sample dashboard (142 orders, 7-min average prep, 93% on time, 81% of guests scanned). No testimonials, no quotes, no review counts, no press.

## 3. Guest flow (as presented vs. as built)

**As presented on the landing page:**
1. Guest scans a QR with the phone camera.
2. The order page opens with the order number already shown. They say no typing, no account and no phone number.
3. The tracking screen shows the venue's branding, a big order number, a status ("being prepared"), and a countdown/progress ring to the estimated ready time (staff pick the minutes per order).
4. **Ready:** the phone rings and vibrates, and a full "your order is ready, come to the counter" screen appears in the venue's style.
5. **After pickup:** a "rate us on Google" button (link set by the owner).
6. Fallback: staff can still call out numbers, and the staff screen shows which guests are following on their phones.

**As built (from /demo, /staff and JS):** there are several ways to identify the order.
- **Typed receipt number:** the counter has a generic shop QR (/s/{slug}). The guest scans it and types their receipt number, which matches what the cashier entered on the staff screen. The /demo page explicitly runs this flow ("customer: type the same number on the phone"). So the landing's "no typing" is true only for the next two modes.
- **"Receipt on screen":** if the venue has a customer-facing display, the cashier can put a QR on it for about 2 minutes that opens that specific order. There is also an auto-claim mode where the rotating QR always points at the next order.
- **POS mode:** with a POS integration (or a small cashier-side agent/device), orders appear automatically and the staff screen hides number entry.
- **Optional printer integration** (printer IPs stored), probably to print a per-order QR on the receipt.
- The order page is /o/{token} with live updates (streaming plus a 20-second refresh fallback), a screen wake lock so the phone doesn't auto-lock, and an optional full-screen mode on Android.
- **Ready moment:** a looping ring sound (`/sounds/bell.mp3`, and the venue can set a custom ring), repeated vibration (Android), a full-screen ready overlay, a mute button and an "I got it" button. If the page is in the background with permission granted, it shows a browser notification. Web Push (VAPID) is sent by the server, and the service worker shows a sticky notification (`requireInteraction`) that reopens the order when tapped.
- **After pickup:** a "thanks" screen plus a Google review link. Loyalty is real, though the landing page doesn't mention it: an optional **stamp card**, stamped automatically on "ready" or by the cashier tapping "stamp" against a stamp code, with gift requests and redemption on the staff screen and a Loyalty tab in the owner dashboard. The privacy policy also describes **Apple Wallet / Google Wallet** stamp cards. No games, no marketing opt-in, no SMS/WhatsApp to guests, no guest data capture.

## 4. Branding, staff/dashboard screens, features, integrations, hardware

- **Venue branding:** logo, colours, animated "waiting" graphic, custom "ready" screen and custom ring sound. Dorak sets these up for the venue; there is no self-serve editor that I could see.
- **Staff screen (/staff, installable PWA "Dorak — orders screen"):** counters (waiting / ready / orders today), a "new order" button or numeric keypad for the receipt number, a "how many minutes?" picker with +/- and "ready immediately", a waiting list, and a ready list ("tap the number when the guest collects"). It rings on every new order (sound needs a first tap), and has a compact/floating-window mode to sit beside the POS on the same PC, a light theme, a "receipt on screen" button, an offline banner with auto-reconnect, and the stamp-card bar. Devices are paired with a linking code or QR from Dorak's team (/link).
- **Owner dashboard (/dashboard, installable):** username/password login (accounts are created by Dorak; "no account? talk to us"). It shows orders per day/week/month, busiest day, average prep time, % ready on time, % of guests who scanned, peak hours, all branches in one view, Excel export, filters (today/7/30 days), and a Loyalty tab.
- **Internal admin (/admin):** shops, payments recorded by hand, renewal sorting ("subscription closest to expiry"), and alerts for shops needing attention. Billing is a manual operation.
- **Features list (as marketed):** unlimited orders, a counter QR poster, a Google review invitation, the owner dashboard, WhatsApp support, branding, 3 languages, and multi-branch.
- **Integrations:** a "connects to your existing cashier system" claim, with POS keys stored encrypted (privacy). **No POS brands are named anywhere.** The fallback is a small device next to the cashier. There is also a printer integration.
- **Hardware:** none for guests. For the venue, any tablet/phone/PC runs the staff screen. A small cashier device is supplied at cost if needed. A customer-facing display is optional.

## 5. Pricing

- **Currency:** Jordanian dinar (JOD), with USD equivalents shown.
- **Monthly:** 20 JOD/month (about $28), cancel anytime.
- **Annual ("best value"):** 150 JOD/year (about $212), framed as saving 90 JOD, about 4.5 months free.
- **Every plan includes every feature.** No limits on orders, customers or staff devices. Per shop (multi-branch pricing not stated).
- **Trial:** the first month is free, with no contract and no setup/installation fees.
- **Payment:** cash or CliQ (Jordanian instant transfer). No card checkout. They promise to contact you a week before renewal.
- **Framing:** priced as "cheaper than a pager set, and you never buy hardware". Low, flat, one-plan simplicity with an annual anchor.

## 6. Locked-phone / closed-browser notification claims

- **Landing/FAQ claim:** on Android, a notification arrives even if the screen is turned off. On iPhone, guests are advised to keep the page open, and the page prevents auto-lock. Closing the browser is not addressed on the landing page.
- **What the code shows:** the service worker comment says it receives "your order is ready" even if the page is closed (Android). This is standard Web Push and **requires the guest to grant notification permission**. The page asks (with throttling: if dismissed, it won't auto-ask again for 7 days), shows browser-specific instructions to re-enable it, and suggests "open in Chrome" for in-app browsers that can't push. No PWA install is required for Android push.
- **iPhone:** the website path relies on wake lock + keeping the page open. A per-order web manifest exists so iPhone users *can* add the page to the Home Screen (needed for iOS Web Push), but this isn't promoted. There is also an **unadvertised native iPhone app** (`dorak-app://` scheme, `/o/{token}?app=1`) that "rings, vibrates and sends notifications", and the privacy policy says Apple delivers iPhone notifications. The landing page still says "no app", so the iOS gap is being solved quietly with an app and is not marketed.
- They log push failures and delivery acks back to the server. They clearly fight reliability issues (old Android, phones without Google services, in-app browsers).

## 7. Languages, markets, company

- **Languages:** the landing page is Arabic only. The guest order page, staff screen and offline page are in **Arabic, English and Turkish**. The privacy policy is in Arabic and English. No /en or /tr URLs.
- **Market:** Jordan (Amman). JOD pricing, a +962 WhatsApp number, and CliQ payments. Turkish support suggests tourist/expat guests, or an early look toward Türkiye, but there is no Turkish marketing site.
- **Company:** a registered sole-proprietor trading name in Amman, Jordan (commercial register number shown in the footer). Contact is a Gmail address, WhatsApp and Instagram. Hosting is Railway. Very small team (code comments name about 2 people).

## 8. Lessons for Hopsira

### What converts well (copy the structure, not the words)
1. **Show the product moving before any copy:** the animated intro plus a looping hero phone that flips from countdown to "ready". The value is understood in 5 seconds.
2. **One promise, one enemy:** pager vs. phone comparison (lost, broken, charging, run out at peak).
3. **Branded-screen gallery with real venues:** the strongest proof on the page. Hopsira should launch with 3–4 real Turkish venues' wait/ready screens.
4. **Zero-risk offer stacked under every CTA:** first month free, no contract, no setup fee, every feature in every plan, we install it for you.
5. **Low-friction local CTA:** WhatsApp with a prefilled message. In Türkiye WhatsApp is equally dominant, so it should be a primary or parallel CTA.
6. **Interactive demo with staff + guest side by side,** plus "try it on your own phone" via QR. Hopsira should do this and *link it prominently* (Dorak hides it).
7. **Owner-language metrics:** % on time, average prep, % of guests who scanned, peak hours, Google reviews.
8. **FAQ that answers the objections directly:** app? POS? hardware? guests without phones? iPhone?

### Weak or missing (where Hopsira can win)
1. **iPhone story is weak and inconsistent:** "keep the page open" on the website, plus an unmarketed native app. Hopsira can win with an honest, tested iOS answer (Home Screen web app push on iOS 16.4+, Wallet pass updates, and/or SMS/WhatsApp fallback) and say so clearly.
2. **"No typing" overpromise:** the default flow is a generic QR + typing the receipt number. Hopsira can make one-scan order binding the default (per-order QR on the receipt or a customer display, or its own POS).
3. **No named POS integrations:** for Türkiye, naming integrations matters (e.g. Turkish POS/adisyon systems, Yemeksepeti/Getir order flows, e-fatura-era POS). Owning the POS removes the integration question entirely.
4. **Loyalty is buried:** stamp cards and Wallet exist but aren't marketed. Hopsira should lead with "the buzzer that brings them back" (loyalty wallet, stamp-on-ready).
5. **Nothing for the wait itself:** no games, menu upsell, "add a dessert", social share or venue content during the wait. A wait-time mini-game or upsell is a clear differentiator.
6. **No guest marketing/CRM:** deliberately collects nothing (privacy-first). Hopsira can offer opt-in (KVKK-compliant) re-engagement such as campaigns and a birthday reward, while keeping no-account scanning.
7. **No self-serve:** manual onboarding, manual billing (cash/transfer) and admin-created logins. This doesn't scale. Hopsira can offer self-serve signup with card/iyzico billing *and* white-glove setup.
8. **Thin proof:** no testimonials, no before/after numbers, no case study. Hopsira should launch with one quantified case (e.g. review uplift, fewer lost pagers).
9. **Marketing site is single-language:** the product speaks Turkish but the site doesn't. A Turkish-first site with TRY pricing, Turkish testimonials and Turkish support hours is an immediate edge in Türkiye.
10. **Pricing has no tiers:** a single flat plan is simple, but there's no multi-branch/chain offer and no upsell path. Hopsira can use a simple Basic/Pro (loyalty, games, POS) split plus a chain tier.
