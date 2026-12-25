# Ad 02: the whole visit on one phone

A 25-second vertical film (1080x1920, 60 fps) in the style of `intro-01`: Paper, Ink, Hop Orange, Manrope,
120 BPM, and nothing hovering over the phone: the screen reacts on its own and a button darkens when pressed (the orange dot only opens and closes the film). Made for the founders to show in person to café and
restaurant owners. No KFC or other venue brand: every screen is Hopsira's own.

Storyboard (seconds):
0 "Sen otur, telefonun seni çağırsın." · 2 number entry: 42 and the check code, "Takip et" ·
4.6 waiting page, scrolled to the games card · 7 games list, scrolled through, Snakes and Ladders opened ·
10.1 a real roll: 3, up the ladder to 22 · 13 a notification banner drops over the game and the phone buzzes · 14 the banner is tapped and
"Hop! Sıran geldi." takes over ·
15.5 stamp card, "Apple Wallet'a ekle" · 17 pass sheet, "Ekle" · 18 card in the wallet, the sixth stamp
arrives · 20.25 "Ödülün hazır" drops as a banner over the Wallet card · 21.75 phone folds into the dot · 22.5 logo, claims,
"çok yakında".

What is real and what is not:
- `assets/screens/entry_*`, `wait_full`, `ready`: the live guest pages of the site running locally
  (demo venue "Demo Kafe", order 42), captured by `capture.mjs`. `hub.png` and `assets/sl/` are the live games
  list and a real two-guest game of Snakes and Ladders (captured 23 December 2026; `sl/` is not committed, 27 MB).
  The live game pages carry an order bar that these captures leave out, and the "find an opponent" step between
  the list and the game is not shown.
- `assets/screens/wallet_*`: the landing page's Apple Wallet **simulation** (`landing/Wallet.svelte`). No pass
  exists yet. By the founders' decision the film does not label it; look at that again before publishing, and
  check the "Apple Wallet" name and the drawn button against Apple's guidelines (see `docs/STATUS.md`).
- The QR on the pass is a drawing. The film shows no customers, numbers, reviews or prices.

Files: `film.html`, `scenes.js`, `engine.js`, `logo.js` (the film; `seek(t)` sets everything from the time),
`render.mjs` (`sheet`, `frames`, `film`), `sfx-cues.json` (real recordings, CC0, credits in
`../intro-01/CREDITS.md`), `hopsira-ad-02-9x16.mp4` (the finished film).

The two notification banners are drawn in the film (a simulation, not labelled). The product does not send
system notifications today: the guest page itself rings, buzzes and shows the Ready screen while it is open.
Say so if an owner asks, and look at this again before publishing.

Publishing notes: "Geliyorum" sits in the bottom fifth of the frame, where Reels and
TikTok draw their own buttons; fine for showing in person, check before posting.
