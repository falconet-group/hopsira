# 13 · UI and UX design system

Five audiences, one brand. None of the surfaces should look like a generic dashboard template. [R §5] Brand source of truth: `brand/` (logo files, `kit/tokens.json`, fonts). This file turns it into a product system in `packages/ui`.

## 1. Fixed brand rules [R §2]

- Primary logo is **one word**: the custom hopping **h** is the first letter of `hopsira`. Use `brand/logo/hopsira-logo-*.svg`. Never place a separate h icon beside a full "hopsira" word. The h alone is for small square uses (app icon, favicon, PWA icon).
- Venue surfaces (guest page, web card, pass) lead with the **venue's** logo. Hopsira appears only as a small "Hopsira ile" line.
- Typeface: Manrope (`brand/fonts/`, SIL OFL).
- Voice: short, warm, Turkish first, English second.
- Note: `brand/kit/brand-guidelines.html` still recommends the older symbol + wordmark lockup first; it must be updated to the one-word rule (discovery report conflict C11).

## 2. Tokens

From `brand/kit/tokens.json`, extended for product use. [R colours, P extensions]

### 2.1 Colour

| Token | Value | Use |
|---|---|---|
| `ink` | #111111 | Text, dark surfaces (KDS) |
| `orange` | #FF5A20 | Brand, Ready, primary buttons with **ink** text |
| `orange-dark` | #C93C0B | Orange **text** on white/paper; links |
| `white` | #FFFFFF | Surfaces |
| `paper` | #F7F6F2 | App background |
| `stone` | #E9E6DF | Dividers, inactive tiles |
| `grey` | #6B6B66 | Secondary text |
| `orange-tint` | #FFE8DE | Highlight backgrounds (from the brand guidelines page) |
| `success` | #1F7A4D [P] | Acknowledged, online |
| `warning` | #B26A00 [P] | Delayed (amber) |
| `danger` | #B42318 [P] | Errors, overdue (red) |

Contrast (WCAG 2.2, computed):

| Pair | Ratio | Allowed for |
|---|---|---|
| Ink on orange | ≈ 6.0 : 1 | All text |
| White on orange | ≈ 3.1 : 1 | **Large text only** (≥ 24 px, or ≥ 19 px bold) |
| Orange-dark on white | ≈ 5.1 : 1 | All text |
| Grey on white | ≈ 5.4 : 1 | All text |
| Grey on paper | ≈ 5.0 : 1 | All text |
| Orange on white | ≈ 3.1 : 1 | Graphics and large text only, never body text |

Venue colours: a venue's primary colour is used only where it passes contrast; the system computes an accessible text colour (ink or white) and falls back to ink/orange when the venue colour fails. [P]

### 2.2 Type

Manrope weights from tokens: body 500, label 600, headline 700, display 800. Tracking: display −0.03 em, headline −0.02 em.

| Style | Size / line | Used for |
|---|---|---|
| `number-xl` | 96 / 1.0, 800, tabular | Order number on Ready and TV board |
| `number-l` | 72 / 1.0, 800, tabular | Order number on tracking; KDS ticket number |
| `display` | 40 / 1.05, 800 | Ready headline, marketing hero (clamped) |
| `headline` | 28 / 1.2, 700 | Screen titles |
| `title` | 20 / 1.3, 700 | Card titles, KDS item lines (28 on KDS) |
| `body` | 16 / 1.55, 500 | Text |
| `label` | 13 / 1.3, 600, +0.08 em uppercase | Labels, pills |

Arabic: Noto Sans Arabic for `ar`, matched weights; Cyrillic covered by Manrope. [P]

### 2.3 Space, radius, elevation

- Spacing scale (px): 4, 8, 12, 16, 24, 32, 48, 64.
- Radius: tiles and cards 20 (brand `radius.tile`), buttons pill (999), inputs 14.
- Elevation: flat by default; one shadow level for sheets; no decorative gradients. [R §5]

### 2.4 Motion

- Purposeful only: status change (200 ms), stamp added (dot hops into place, 400 ms, echoing the logo's hopping dot), Ready takeover (instant, then a 2× flash).
- `prefers-reduced-motion`: no flash, no hop, cross-fades only.

### 2.5 Sound

| Sound | Where | Source |
|---|---|---|
| Ready (signature) | Guest page | To be produced with ElevenLabs after a quote: concepts soft chime, two-tone, friendly alert, modern buzzer; founders pick one [R §8] |
| Almost ready | Guest page | Softer variant of the chosen Ready sound |
| Stamp, reward | Web card | Short UI sounds |
| New ticket | KDS | Distinct from the guest sound |
| Game | Games | Quiet sprite |

All files: Opus + AAC fallback, loudness-normalised (−16 LUFS for Ready, −24 LUFS for UI), stored in `assets/audio/…` with originals separate from optimised finals. A good sound file does not solve browser limits; that is `10-notification-capabilities.md`. [R §8]

## 3. Surfaces

### 3.1 Guest (phone, one hand, sunlight)

- One task per screen; primary action in the thumb zone (bottom third).
- Paper background, white cards, ink text; order number huge; status as a pill.
- Targets ≥ 48 × 48 px; inputs ≥ 56 px tall.
- Ready = full-screen orange with ink text (white text only at ≥ 24 px).

### 3.2 Cashier (pressure, speed)

- Landscape tablet; products as photo tiles 160 × 120 minimum; targets ≥ 56 px.
- Instant feedback: optimistic UI with a clear "sending…" state for ÖKC and status calls; errors inline, never modal chains.
- Active orders strip always visible.

### 3.3 Kitchen (2 m away, wet hands)

- Dark mode by default (ink background, white text, orange for Ready, amber/red for delay).
- Ticket number 64 px, items 28 px, modifiers 22 px indented.
- Whole ticket is the tap target; bump-bar keys.

### 3.4 Owner (what happened today, what to do)

- Home: four numbers (orders, average prep time, on-time share, scan rate) + one "what to do" line + a 7-day sparkline each.
- Reports as clean tables and one chart type per question; export buttons on every table.
- Charts follow the dataviz rules (single accent colour = orange, grey for comparison).

### 3.5 Hopsira admin (complete visibility, safe controls)

- Dense tables, but destructive actions need typed confirmation (restaurant name) and a reason.
- Distinct top bar colour (ink) so nobody confuses admin with a venue dashboard.

### 3.6 TV board

- Two columns: "Hazırlanıyor" (grey numbers) and "Hazır" (orange tiles, ink numbers, `number-xl`).
- New Ready number pulses once; no sound by default.

### 3.7 Marketing website

- Turkish first; language switcher; fast on low-end Android; works without video (the logo reveal `brand/motion/hopsira-wordmark-reveal-16x9-1080p.mp4` is progressive enhancement with a static end frame).
- Interactive phone mockup built from real product components, not screenshots, so it can never show unbuilt features. Unbuilt features are labelled "Yakında". [R §11.5]

## 4. Components (packages/ui)

Button (primary orange/ink text, secondary ink outline, quiet), Pill (status), OrderNumber, Countdown ring, Tile (order tile with markers: following, verified, not acknowledged), Sheet, Toast, Keypad, PinPad, CodeInput (check code, short code), Card (stamp card), Stamp dots, LanguageSwitcher, QR (rendered from a QR library, never generated imagery [R §8]), EmptyState, Table, Chart (bar, line, heatmap).

Each component: keyboard operable, visible focus ring (2 px orange-dark + 2 px white offset), RTL-safe, documented with examples.

## 5. Accessibility baseline [R §5]

WCAG 2.2 AA: contrast as in §2.1; focus visible; targets ≥ 24 px (guest and POS go further, ≥ 48/56); `prefers-reduced-motion`; text resizes to 200 % without loss; screen-reader labels in every supported language; the Ready dialog is announced; no information by colour alone (delay also shown with a clock icon and text).

## 6. Generated assets policy

- Higgsfield for marketing visuals, background art directions, wallet strip-art directions; cost quoted and approved before generation. [R §8]
- Never AI-generated text, logos, barcodes or QR codes where exact output is required. [R §8]
- Asset library layout as in the brief: `assets/branding`, `icons`, `illustrations`, `generated/higgsfield`, `generated/adobe`, `animations`, `games`, `wallet-cards`, `audio/notifications`, `audio/voices`, `audio/game`, `audio/ui`, each with originals separate from optimised finals and a short README. [R §8]
