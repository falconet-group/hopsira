# Landing page: reference analysis and how Hopsira uses it

Reference: the "Spark" landing page video, 0:02 to 0:21 (founders' file, not in the repo).
We take its motion and level of finish, not its brand, text, pictures or exact layout.

## 1. What the reference does

| Topic | Observation |
|---|---|
| Visual style | A light page with large rounded corners set in a dark frame. Much white space, one strong accent colour, soft shadows, rounded cards, pills and buttons. |
| Sections | Hero, "how it works" title, feature grid, large statement, call to action, testimonials, footer with a large wordmark. |
| Typography | Very large, tight, medium-weight headlines broken over two or three lines and offset left and right. One word sits on a tilted coloured pill. |
| Colour | Dark text on white, one vivid accent used sparingly, greys for secondary text. |
| Animation types | Text wipes in behind a thin line; pills and icons pop in with a small overshoot; rings pulse behind the pill; small tiles float; numbers count up; cards rise in one after another. |
| Scroll | A gliding, inertial wheel scroll. Movement is tied to scroll position, not only triggered by it. |
| Transitions | The hero stays back and shrinks slightly while the next white section slides up over it. Later sections grow into place. |
| Floating elements | Small rounded tiles with icons around the phone and around headlines, each drifting at its own speed. |
| Cards | Each card is a small product showcase: a picture or interface preview on top, short text below. |
| Timing | Entrances take 0.6 to 1 second with soft ease-out; items in a group start 80 to 150 ms apart; nothing bounces more than once. |

## 2. How each technique is used for Hopsira

| Technique | Where | Kind of motion |
|---|---|---|
| Dark frame around a light canvas | Whole landing page (navy frame, paper canvas) | Static |
| Opening | Hopsira logo writes itself on, then flies to the header | One-off |
| Hero with phone and floating tiles | Welcome section; the phone shows the real guest screen | Staggered text, continuous floating, scroll parallax |
| Section sliding over the hero | Everything after the hero rides on one sheet | Scroll-linked |
| Title with tilted pill and rings | "Nasıl çalışır", example story, closing statement | Staggered text, pop-in, continuous pulse |
| Feature grid | Benefit tiles, and the eight platform cards with moving pictures | Scroll-triggered, continuous loops, hover |
| Product story | Example story pinned to the screen; scrolling changes the phone | Scroll-linked, interactive |
| Large statement with floating tiles | "Restoranın. Tek akıllı sistem." | Staggered text, floating, scroll-linked tiles |
| Call to action | One paragraph and two buttons under the statement | Pop-in, hover |
| Testimonials | Three clearly marked placeholders (there are no customers yet) | Scroll-triggered, hover, swipe on phones |
| Footer wordmark | Large Hopsira logo wipes in, navigation and legal links | Scroll-triggered, hover |

Rules we keep:
- Colours are Hopsira's own: Hop Orange and dark navy. The reference's purple is not used.
- Product pictures are drawings of the real or planned product. The two parts that exist today say
  "Bugün hazır"; the six planned parts say "Yakında".
- No invented customers, reviews, numbers or social accounts.
- Only `transform`, `translate`, `scale` and `opacity` move. With "reduce motion" on, the page is still.
- Layout is fluid from 320 px phones to 1920 px screens; on phones the motion is simpler.

## 3. Where the code lives

- `apps/web/src/lib/motion.css`: text wipe, pop-in, rise-in, floating, hover lift, scroll-linked rise.
- `apps/web/src/lib/motion.ts`: `reveal` (starts an entrance when in view), `count` (counting numbers).
- `apps/web/src/lib/scroll.ts`: gliding scroll (Lenis) and `scrub` (scroll position to CSS variables).
- `apps/web/src/lib/components/landing/`: one component per section.

## Added 16 December 2026

| Motion | Where |
| --- | --- |
| Soft glass cursor (reference 0:02–0:04, over the store buttons) | `landing/Cursor.svelte` |
| Fixed curved frame and scroll progress line | `.rim` in `routes/[[lang=lang]]/+page.svelte` |
| Rings spreading from the phone, pointer drift of phone and tiles | `landing/Hero.svelte`, `pointerShift` in `lib/motion.ts` |
| Moving band of the three promises | `landing/Ticker.svelte` |
| Cards leaning towards the pointer | `tilt` in `lib/motion.ts`, used in `landing/Platform.svelte` |
| Ring on button hover | `btn-ring` in `lib/global.css` |
