# Games: design system

How the games look, move and sound, so every game feels like part of the same Hopsira page.
Screenshots of the current build: `docs/games/screenshots/` (Pixel 7 size, Turkish and Arabic).

## 1. Principles

- **The order is the main thing.** A sticky order bar sits on top of every game: back to order, order number, status, ready time with a small progress ring, sound on/off. The Ready card always wins over a game.
- **Calm, quick, one hand.** Big touch targets (a Tic-Tac-Toe cell is about a third of the screen width), no tiny controls, nothing that needs two hands or a landscape phone.
- **Hopsira colours, not arcade colours.** Hop Orange for "you" and for the main action; navy ink for the opponent and for text; white cards on the paper-grey page.
- **Honest.** Unbuilt games say "Yakında" (Coming soon) and cannot be opened into a fake game.
- **Strangers stay strangers.** No names, avatars, chat or emoji between guests. The other player is "Rakip".

## 2. Tokens used

All from `packages/ui/src/tokens.css`; games add no new colours.

| Use | Token |
|---|---|
| Your mark, your turn bar, main buttons | `--hop` (Hop Orange `#ff5a20`) |
| Opponent mark, text, dark buttons | `--ink` (navy `#14143c`) |
| Page | `--paper` |
| Cards, board | white, radius 32 px, soft shadow |
| Grid lines, disabled | stone greys |
| Font | Manrope 600–800; numbers use tabular figures |

Arabic is right to left: the order bar, the player bar and the lobby mirror; the board itself does not (a 3×3 grid has no reading direction).

## 3. Shared components

| Component | Look and behaviour |
|---|---|
| `OrderBar` | Sticky top bar, described above. |
| `GameCard` | Library card: art tile, "1v1" or "Tek" (solo) tag, title, one-line description, "Oyna" (Play) button or a grey "Yakında". |
| `GameArt` | One small SVG picture per game, drawn in code (no image files). |
| `Lobby` | Game art and title; orange "Find opponent" with a one-line explanation; "Play with a friend": create code, or type a friend's code; a privacy line. While searching: a pulsing dot, a counter and Cancel. |
| `VersusBar` | Two player chips (you on the reading-start side) with mark and wins; round number; a full-width turn bar, orange on your turn with seconds left, grey on theirs; notes for "opponent away" and "opponent's order is ready". |
| `ResultPanel` | Win / lose / draw / ended, the reason in one line, the running score, "Play again", "New opponent", "Games". A short confetti burst on a win only when the phone allows motion. |
| `VersusHost` | Holds the flow from lobby to result; shows "Opponent found" for a moment when a match starts. |

## 4. Motion

- Marks draw themselves with a stroke animation (260 ms); the winning line sweeps across (420 ms).
- Buttons press down slightly; the searching dot pulses.
- Everything is off when the phone asks for reduced motion (global rule in `global.css`; confetti only under `prefers-reduced-motion: no-preference`).
- No motion runs in the background while the Ready card is up.

## 5. Sound

- Sounds are made in the browser for now (`apps/web/src/lib/games/sound.ts`): short tones for tap, place, opponent move, match found, win, lose, draw, last-seconds tick and refused move. They are quiet (volume 0.16) and never louder than the Ready ring.
- The sound button in the order bar mutes game sounds; the choice is remembered on the phone. The Ready ring is separate and is never muted by the game button.
- Game sounds stop while the Ready card is up.
- Real sound files, once approved (§6), go in `apps/web/static/assets/games/audio/`. `SoundBus` will play a file when one exists for a sound and fall back to the built-in tone when not.

## 6. Assets waiting for approval (nothing generated)

Both services cost credits. The founder asked to approve before anything is generated. Nothing in this section has been created, and no request has been sent to either service.

**Next step:** if the founder wants these, I ask each service's own cost estimator for the exact credit price of the list below and show it, then generate only what is approved.

### 6.1 Sounds (ElevenLabs sound effects)

Shared, used by every game, replacing today's built-in tones. Each under one second, soft, no voices:

| Name | For |
|---|---|
| `tap` | Any button |
| `place` | Your move lands |
| `opponent` | Opponent's move lands |
| `match` | Opponent found |
| `win` | Round won (short, warm, not a fanfare) |
| `lose` | Round lost (gentle, not mocking) |
| `draw` | Draw |
| `tick` | Last 5 seconds of your turn |
| `error` | Move refused |

Per game, when that game is built:

| Game | Sounds |
|---|---|
| Snake and Ladders | dice roll, ladder climb, snake slide |
| Four in a Row | disc drop |
| Snake | eat, crash |
| 2048 | tile merge |
| Memory Match | card flip, pair found |
| Minesweeper | reveal, flag, mine |
| Dots and Boxes | line drawn, box closed |

That is 9 shared + 14 per-game = 23 short sound effects, each probably generated 2–3 times to choose the best.

Files: `apps/web/static/assets/games/audio/<name>.mp3` (shared) and `apps/web/static/assets/games/<game>/<name>.mp3`. Target under 30 KB each.

### 6.2 Artwork (Higgsfield images): optional

The library cards already have clean SVG pictures drawn in code (see `screenshots/02-library.png`), which load instantly and match the brand. Generated artwork is therefore **optional**. If wanted:

| What | How many |
|---|---|
| One square card illustration per game, flat, Hop Orange + navy on light background, no text | 8 |

Files: `apps/web/static/assets/games/<game>/card.webp`, 256×256 and 512×512, under 40 KB.

My recommendation: generate the sounds (they make the games feel finished) and keep the SVG art for now.

### 6.3 Adobe

Not needed for phase 2. If wanted later for polishing artwork, the Adobe connector needs a sign-in in Claude first.
