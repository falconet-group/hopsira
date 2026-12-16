# 08 · Customer experience (guest QR page)

The guest is in a queue, phone in one hand, maybe in sunlight. One thing per screen. No registration. [R §5]

Copy below is Turkish first, English second; Arabic, Russian and German are translated from the Turkish source by a native speaker before launch (machine drafts are marked `needs-review` in the catalogue). [R D5, P] Lines in use from the brand: "Hop! Sıran geldi.", "Sen otur, telefonun seni çağırsın.", "Uygulama yok · Cihaz yok · Bekleme yok". [R]

## 1. Screens

### 1.1 Branch landing (`/v/{branchSlug}`)

Shown after scanning the counter poster.

| Element | Content |
|---|---|
| Header | Venue logo + name. Small "Hopsira ile" line at the bottom of the page, never beside the venue logo |
| Title | TR "Sipariş numaranı gir" · EN "Enter your order number" |
| Input | Large numeric keypad field (`inputmode="numeric"`), 1–4 digits |
| Check code | Shown only when the branch uses codes: "Fişteki 2 harf" · "2 letters on your receipt", uppercase, auto-advance |
| Button | "Takip et" · "Track" |
| Help | "Numaran fişinde ya da kasadaki ekranda" · "Your number is on your receipt or the counter screen" |
| Language | Globe button top-right (top-left in Arabic) |

### 1.2 Tracking

| Element | Rule |
|---|---|
| Order number | The biggest thing on screen (≥ 72 px) |
| Status pill | Bekliyor / Hazırlanıyor / Neredeyse hazır / Hazır |
| Countdown | Ring around the number; mm:ss; under it "Tahmini · yaklaşık 09:41" · "Estimate · about 09:41". Always labelled as an estimate [R] |
| Queue line | "Senden önce 3 sipariş var" when known [P] |
| Unlock card | Until tapped: big button "Sesi aç · Hazır olunca çalsın" · "Turn on sound · We'll ring when it's ready". After tap: small green line "Ses açık · Ekran açık kalacak" |
| Push card | Android: "Bildirim de gönderelim mi?" → permission prompt. iPhone: a one-time tip "Sık geliyorsan ana ekrana ekle, kilitliyken de haber verelim" with a 3-step illustration; never a blocker |
| iPhone guidance | Under the unlock card: "Bu sayfayı açık bırak. Sessiz moddaysan sesi duymayabilirsin." · "Keep this page open. In silent mode you may not hear the sound." [F notifications §2] |
| Games | Row of game tiles: "Beklerken oyna" · "Play while you wait" |
| Venue panel | Optional: today's offer, Wi-Fi, Instagram (venue content) |
| Reduced view | For number-only sessions: no "Geliyorum", no card claim; line "Tam takip için kasadaki QR'ı okut" |

### 1.3 Almost ready (countdown reached zero, or status almost_ready)

Pill turns orange, one soft chime (if unlocked), text "Neredeyse hazır, takipte kal" · "Almost ready, stay close". No takeover. [P G-10]

### 1.4 Ready takeover

```
┌─────────────────────────────┐
│   (full screen Hop Orange)  │
│                             │
│     Hop! Sıran geldi.       │
│            57               │
│     Teslim noktası: Bar     │
│                             │
│   [ Geliyorum ]  (white)    │
│   Sesi kapat                │
└─────────────────────────────┘
```

- Covers everything, including a running game (game paused). [R]
- Sound: the signature ready sound, played 3 times over 6 s, then every 10 s until "Geliyorum", "Sesi kapat" or 2 minutes. [P]
- Android: `navigator.vibrate([400,150,400,150,800])` with the same repeats. iPhone: no vibration is possible from the web [F]; the screen also flashes between orange and white twice (reduced-motion: no flash, static).
- Title updates to "57 HAZIR · Hopsira" so a guest on another tab sees it. Favicon shows a dot.
- Number-only sessions see the same takeover without "Geliyorum".
- "Geliyorum" closes the takeover and, when the branch has a review link, opens the Google review page in a new tab; the line "Google yorum sayfası açılır" · "Opens our Google review page" sits under the button so it is not a surprise. The guest page stays open behind it with the acknowledgement and a "Google'da değerlendir" button. Same for every guest, no rating question, no reward. [R G-14a, founders 16 Dec 2026]
- Accessibility: `role="alertdialog"`, focus moves to the dialog, announced by screen readers.

### 1.5 Thank-you (after Completed)

| Element | Content |
|---|---|
| Title | "Afiyet olsun!" · "Enjoy!" |
| Review | Button "Google'da değerlendir" · "Review us on Google", to the branch link, same for every guest, shown before any loyalty prompt. No stars, no rating question before it, no reward for it [R §4.4] |
| Private note | Optional "İşletmeye not bırak" field, always beside (never instead of) the Google button [P, from docs/03] |
| Loyalty | Card offer (1.6) or the card's new stamp count if a card is on this device |

### 1.6 Loyalty offer and web card

- Offer: "Damga kartını al · 8 damgada 1 kahve bizden" · "Get your stamp card · 8 stamps, 1 coffee on us". Button "Kartımı oluştur". No name, no phone. [R]
- After creation: web card view (venue logo, stamps as dots in brand orange, "3/8", reward text, QR + 6-character code). Saved on this device.
- iPhone and the venue has Apple Wallet connected: official "Add to Apple Wallet" badge, secondary to the card. [F wallets A5]
- Android: web card only ("Kartın bu telefonda kayıtlı. Ana ekrana ekleyebilirsin.") until Google Wallet is available in Türkiye. [F]
- Stamp claim: if this session is verified and the order is completed, the first stamp is added at once with a small stamp animation and sound.

### 1.7 Messages

| Case | TR | EN |
|---|---|---|
| Not found | Bu numarayı bulamadık. Fişindeki numarayı kontrol et. | We couldn't find that number. Check your receipt. |
| Wrong day | Bu sipariş bugüne ait değil. | This order isn't from today. |
| Collected | Bu sipariş teslim edildi. Afiyet olsun! | This order has been collected. Enjoy! |
| Cancelled | Siparişin iptal edildi. Kasaya uğrar mısın? | Your order was cancelled. Please check with the counter. |
| Too many tries | Çok fazla deneme. 1 dakika sonra tekrar dene. | Too many tries. Try again in a minute. |
| Offline | Bağlantı koptu. Tekrar bağlanıyoruz… Bu sırada ekrandaki numaraları takip et. | Connection lost. Reconnecting… Meanwhile watch the screen at the counter. |
| Venue paused | Bu işletme şu an Hopsira kullanmıyor. | This venue isn't using Hopsira right now. |

## 2. The wait as a product

- Waiting animation built from the venue's colours and logo (no generated food imagery by default). [P]
- Games (11-gaming-system.md) on demand.
- Honest ETA from real data: per branch and product, median of the last 14 days at that hour, adjusted by current queue length. [P] Shown as a range when uncertain ("6–8 dk").
- Venue panel content is set by the venue; no third-party ads. [R from docs/02]

## 3. Performance budget

- First load: HTML ≤ 15 KB, CSS ≤ 15 KB, JS ≤ 80 KB gzipped, logo ≤ 30 KB WebP. [P]
- Font: Manrope subset (Latin Extended + Turkish + Cyrillic) as WOFF2, `font-display: swap`. Arabic: a Noto Sans Arabic subset loaded only for `ar`. [P]
- Ready sound ≤ 40 KB (Opus/AAC), preloaded after the unlock tap.
- Works on Android 8+ Chrome and iOS 16.4+ Safari; degrades gracefully below. [P]

## 4. Arabic (RTL) rules

- `dir="rtl"`, mirrored layout via logical CSS properties.
- Order numbers, check codes and times stay Western digits and left-to-right inside an isolate (`<bdi>`).
- Countdown ring direction mirrors; arrows mirror; the logo never mirrors.

## 5. Privacy on the guest page

- No cookies other than the session token (first-party, functional) and the card token if the guest creates a card. No analytics cookies without consent. [R §7]
- KVKK short notice link in the footer of every guest screen.
