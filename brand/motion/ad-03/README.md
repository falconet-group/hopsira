# Ad 03: "Is my order ready?" with a voice-over, in Turkish, English and Egyptian Arabic

A vertical film (1080x1920, 60 fps) for café and restaurant owners. It opens on a question, runs on a
voice-over, and walks through the whole visit: receipt, QR, number, wait time and games, "Ready", the phone
rings, Google review, and the three things Hopsira does away with. One cut per language; the length follows the
voice (Turkish 45.6 s, English 44.8 s, Arabic 40.4 s).

## Do not publish yet

1. **The receipt-printer scene shows something that does not work yet.** Today an order reaches Hopsira when
   the cashier taps "New order" or types the number. "The order lands on its own from the printer" exists only
   as a simulation in an open pull request (`POST /api/v1/intake/{slug}/receipts` and
   `scripts/simulate-receipts.mjs`); the program for the till PC is not built and nothing was tried on a real
   till or printer. The founder chose to keep the line (25 Dec 2026). Publish only once it works on a real till,
   or cut the scene (cues `print` to `scan` in `copy.js`).
2. **Nobody who speaks the language has checked the voice-overs.** The Turkish and Egyptian Arabic wording and
   the way each voice says "Hopsira" need a native listen. So do the on-screen lines in `copy.js`.
3. **The café footage is AI-generated** (Higgsfield, three 5-second clips, 105 credits). Switch on the
   platform's "AI-generated" label when posting (Instagram, TikTok and YouTube all ask for it for realistic
   footage).
4. **The music is not licensed.** The films without music (`hopsira-ad-03-<lang>-9x16.mp4`) carry voice and sound
   effects only. The founder asked for a music bed (25 Dec 2026): the `-music.mp4` versions carry the instrumental
   of Tame Impala's "Loser", from a file the founder supplied, about 10 dB under the voice and dipped while it
   speaks. No licence for commercial use has been obtained; Instagram or TikTok may mute or remove such a post,
   and it cannot run as a paid ad. Three generated instrumentals (ElevenLabs) are in `music/` as an alternative.
   Neither the song nor the films are in the repository.

## Creative brief

- Audience: owners and managers of cafés and counter-service restaurants (Türkiye, Gulf and Egypt, English speakers).
- Objective: qualified messages to @hopsira.tr. One message: the customer's own phone is the buzzer.
- Call to action: "Run a café or restaurant? Message us." + @hopsira.tr. The end card closes with "Powered by TheFalconetGroup"
  (founder, 25 Dec 2026). It sits low on the frame, where Instagram and TikTok lay their own caption, so it can be
  partly covered there.
- Hook (first 2 s): a customer leaning over the counter while the question is asked aloud and pops up in
  speech bubbles: "How many times a day does a customer ask, 'Is my order ready?'" It names the owner's daily
  irritation before any logo.
- The founder's script follows a competitor's ad closely, so the voice-over keeps the order of ideas and the
  opening question but is written in our own words (founder's choice). The Arabic avoids the competitor's brand word.
- Founder's instructions during the build: order numbers only, no letters (the two-character check code is
  switched off for the captures); nothing public says "demo", "test" or "simulated"; five gold stars inside
  the Google review button (added to the product: `apps/web/src/lib/components/ReviewStars.svelte`).

## Storyboard (cue names from `copy.js`; times differ per language)

| Cue | Picture | Source |
| --- | --- | --- |
| `q`, `q2` | Customer asks at the counter, swamped barista; question bubbles | AI footage + type |
| `let` | She sits with her phone and smiles; "Let the phone answer." | AI footage + type |
| `meet`, `meet2` | Navy; logo writes on; a buzzer turns into a phone showing the waiting page | Logo, drawing, real screen |
| `print`, `lands`, `nobody` | Printer prints receipt 42; 42 flies onto the cashier panel and its tile appears | Drawing + real cashier panel, dark mode (**the till link is not built, see above**) |
| `scan`, `enters`, `sits` | QR stand, phone scans, types 42, "Track", waiting page | Drawing + real screens |
| `games`, `wait` | Games list; the status pill with the estimated time is outlined | Real screens |
| `up`, `taps`, `phone`, `rings` | Cashier taps "Sipariş hazır" on order 42 in the cashier panel; the page scrolls to the ready order; the phone rings | Real screens |
| `after` | Thank-you page with "Review us on Google"; five stars pop above the phone | Real screen + decoration |
| `no1`..`no3` | No buzzers. No crowd. No app. | Drawings + type |
| `relaxed`, `thats` | Two closing lines, logo, call to action, @hopsira.tr | Type + logo |

## What is real and what is not

- The phone screens are captures of the site running locally (`capture.mjs`, per language, order 42).
  Three things are changed at capture time, at the founder's instruction (the product itself dropped its
  "test order / test venue" banners and renamed the trial café "Hopsira Kafe" later the same day): the trial site's "this is a test order / test venue" notes and its "the test is done, request a demo"
  block are hidden, the hint "for full tracking, scan the QR at the counter" is hidden, and the trial venue's
  name ("Demo Kafe") is replaced by a neutral "Kafe" / "Café" / "الكافيه".
- The thank-you page shows the review button only when a venue has a Google review link; the captures use a
  placeholder link (`DEMO_GOOGLE_REVIEW_URL` given to the API on the command line, not saved anywhere).
- The phone rings only while the page is open. The film does not claim push notifications.
- Drawn here: the printer and receipt, the QR stand and the camera view while scanning (the QR is a pattern,
  not a working code), the buzzer, crowd and app icons, the stars over the phone, the orange outlines and the
  darkening of a pressed button.
- The game clip in the Turkish cut is a recorded two-guest game (`../ad-02/assets/sl`, Turkish only). The
  English and Arabic cuts stay on the games list instead.
- The tablet shows the real cashier panel (`/kasa/{slug}`, branch `claude/cashier-panel-617685`, pull request 2,
  not merged yet) in its dark look, captured by `capture-kasa.mjs` at 960x594 from that branch running locally
  with a throwaway in-memory database. Orders 41 and 42 were sent through the panel's own printer intake
  endpoint, the way the till simulator does it: so the "Yazıcı" tags and "Yazıcıdan son sipariş" are what the
  panel really shows, but no real till or printer was involved (item 1 above). The clock and the "ready at"
  times are those of the capture. After the tap the film scrolls the page to the "Hazır · teslim bekliyor"
  list; the real page does not scroll by itself.
- The panel exists in Turkish and English only, so the Arabic cut shows the English panel.
- No customers, numbers, prices or reviews are shown or claimed. The five stars are decoration, not a rating.

## AI footage prompts (Higgsfield, 9:16, 5 s each, 24 fps, sound removed)

- `assets/live/a_ask.mp4`: a woman in her early thirties in a mustard knit sweater leans on a wooden café
  counter and asks the barista (short beard, navy apron) something, pointing; bright modern café, orange cups;
  handheld, shallow focus; no readable text, logos or phone screens.
- `assets/live/b_cashier.mp4`: the barista behind the counter, swamped, raises a hand: "one moment"; customers'
  shoulders in the foreground; same café and light.
- `assets/live/c_phone.mp4`: the same woman relaxed at a window table, her phone buzzes, she looks, smiles and
  starts to get up; no readable screen.

## Voice, sound, captions

- Voice: ElevenLabs (`assets/vo/<lang>.mp3`). Turkish: Bilal Uygur. English: Perseus. Arabic: Essam (Egyptian).
- Sound effects: real recordings (CC0, credits in `../intro-01/CREDITS.md`), placed by `sfx.mjs` from the same
  cues as the picture and dipped under the voice by the mixer.
- Captions: one phrase at a time in a navy pill, key words in orange, kept above the bottom 330 px and below
  the top 220 px that the apps cover. Arabic is right to left in the Dubai font.

## Publishing package

- Captions, cover text and hashtags for each cut are in `captions.md` (one block per language, ready to copy).
- Reel covers: `covers/hopsira-ad-03-cover-tr.png`, `-en.png`, `-ar.png` (1080x1920) and `covers/grid-preview.png`.
  Each shows one old way of waiting: a sand timer on cream (Turkish), a counter bell on orange (English), a guest
  buzzer on dark (Arabic), standing on one line, with the dotted line hopping across the three. They continue the
  page's current row of cream, orange and dark columns. To get Turkish, English, Arabic from left to right, post
  the Arabic reel first and the Turkish one last. The photos are AI-generated by the founder on another platform
  from `covers/photo-prompts.md` (`covers/gen/hero-*.png`); the type and the logo are real files composed by
  `covers/build_bg.py` and `covers/compose.mjs`. Instagram shows the middle 3:4 of a cover in the grid.
- Post each language to the audience that speaks it; share to Stories with a "message us" sticker. Check the
  account's own audience hours rather than a general "best time".

## Checks and measurement

- Before posting: items 1 to 4 above; watch each cut with sound off (the captions must carry it); watch on a
  phone; confirm the handle and that messages to @hopsira.tr are being answered.
- Measure: watch time and the share who pass 3 s, sends and saves per reach, profile visits, and above all
  messages from café and restaurant owners. Look at 24 hours, 72 hours and 7 days.
- Next test: the same film opening straight on the ringing phone, against this question opening.

## Files

`film.html`, `parts.js`, `scenes.js`, `engine.js`, `logo.js` (the film; `film.html?lang=tr|en|ar`, `seek(t)` sets
everything from the time) · `copy.js` (words, captions and voice cues per language) · `meta.js` (positions on
the captured screens, written from `assets/<lang>/meta.json`) · `kasa.js` (the same for the cashier panel) · `capture.mjs` (guest screens) · `capture-kasa.mjs` (cashier panel) · `render.mjs`
(`sheet`, `frames`, `film`) · `sfx.mjs` (sound cue sheets) · `assets/live/` (the three café clips and their frames, 38 MB) and the finished films are not committed: the
clips are in the Higgsfield account, and the frames are made from them with ffmpeg at 1080x1920 as
`frames/a000.jpg`, `b000.jpg`, `c000.jpg` and so on.
Finished films: `hopsira-ad-03-tr-9x16.mp4`, `hopsira-ad-03-en-9x16.mp4`, `hopsira-ad-03-ar-9x16.mp4`.
