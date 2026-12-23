# Intro 01: "Hop."

A 20-second vertical film (1080x1920, 60 fps): one orange dot leaves the logo, carries the order
from the counter to the table, and comes home. 120 BPM, something on every beat.

- `film.html`, `engine.js`, `scenes.js`, `logo.js`: the film. `window.seek(t)` sets every style from
  the time alone (no CSS animations, no timers). Open `film.html` in a browser and call `seek(7.3)`.
- `logo.js` holds the logo from `brand/logo/hopsira-logo-color.svg`; rebuild it if the logo changes.
- `render.mjs`: `node render.mjs sheet out.png` (one frame per beat) or `node render.mjs film pic.mp4`
  (Playwright, 3 sub-frames per frame blended with ffmpeg tmix).
- `sfx-cues.json`: every sound and the frame it sits on. Mixed with the real-sfx skill's `mix.py`;
  `sfx-cue-report.md` is its report. All sounds are real recordings, CC0: see `CREDITS.md`.
- `hopsira-intro-01-9x16.mp4`: the finished film. `hopsira-intro-01-sfx.wav`: its sound alone.

The QR code is a drawing, not a working code. Hopsira is not live: the film shows no customers,
numbers, reviews or prices, and ends on "çok yakında".
