# Games: design system

How the games look, move and sound, so every game feels like part of the same Hopsira page.
Screenshots of the current build: `docs/games/screenshots/` (Pixel 7 size, Turkish and Arabic).

## 1. Principles

- **The order is the main thing.** A sticky order bar sits on top of every game: back to order, order number, status, ready time with a small progress ring, sound on/off. The Ready card always wins over a game.
- **Calm, quick, one hand.** Big touch targets (a Tic-Tac-Toe cell is about a third of the screen width; a Dots and Boxes line is thin to look at but has a tap area at least 42 px deep), no tiny controls, nothing that needs two hands or a landscape phone.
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

Arabic is right to left: the order bar, the player bar and the lobby mirror; the boards themselves do not (a grid has no reading direction).

Dots and Boxes marks each player twice: by colour (orange, navy) and by shape (a round mark for the first seat, a square one for the second), on the lines they draw, the boxes they win and in the player bar. Closing a box shows "Kutu senin, bir daha!" because getting another turn is the heart of the game.

Four in a Row follows spec 11 §4.0 in Hopsira's own look: a navy frame with round holes, orange discs and white discs. The white disc has a small orange dot (the hopping dot of the logo), so the two discs differ in shape, not only colour; in the player bar they show as ● and ◉. Tap anywhere in a column; on a computer, ←/→ choose a column and Enter drops. A faint ghost disc shows where yours will land, discs fall with a small bounce, and the winning four get an outline and hop twice. No bounce or hop with reduced motion. On a 360 px phone each column is about 44 px wide.

Snake and Ladders uses a 10 × 10 board of white and paper squares numbered in small grey, square 100 in orange tint. Ladders are dark-orange rails and rungs; snakes are navy curves with a round head and two white eyes, so they differ by shape. The pieces match the player bar: a round orange one and a square navy one, each with a white edge, side by side when they share a square, waiting under the board ("Başlangıç") until their first roll. Below the board sit a die and a large "Zarı at" button. The die shakes, the piece hops one square at a time, then climbs or slides, with `dice-roll`, `ladder-climb` and `snake-slide`. A short note says what happened ("4 attın. Merdiven! 17 → 44"). Reduced motion: no shake and no hop, the piece just moves.

Snake (spec 11 §3) draws on a white board with a faint paper checker. The head is the orange dot of the logo with a small white eye facing the way it goes; the body is navy, joined segment to segment; the food is a hollow dark-orange ring, so it differs from the head by shape as well as colour. Score and best sit above the board, Pause beside them. Before a game, after it, and when paused, a white veil over the board holds the title, a one-line how-to, the main button and two options: "Duvarlardan geç" (walls wrap) and "Yön tuşlarını göster" (a 64 × 56 px arrow pad under the board, kept in screen order in Arabic too). The score number pops when it rises; not with reduced motion. Sounds: `snake/eat` and `snake/crash`.

Minesweeper follows its card art: closed squares are navy tiles, open ones white with the number in navy (1), green (2), dark orange (3), red (4) or amber (5 and up), so the digit carries the meaning and colour only helps. A flag is an orange pennant on a light pole; a mine is a round navy mine with spikes. The square that went off turns Hop Orange, the other mines show on stone, and a wrong flag is faded and struck through. Below the field a two-button switch says what a tap does, Aç or Bayrak; in Bayrak mode the closed squares turn a lighter navy. An opened area ripples out from the square tapped. Squares animate colour only (no scaling), which keeps taps within a frame on a slow phone. The result panel sits under the field, so the mines stay visible after a loss. Sounds: `minesweeper/reveal`, `minesweeper/flag`, `minesweeper/mine`, and `win`.

Between "Find opponent" and the friend code, every 1v1 lobby has a "Bu telefonda" block: "İki kişi, tek telefon" and "Bilgisayara karşı" with three level buttons (Kolay, Orta, Zor). Snake and Ladders shows one "Oyunu başlat" button instead, with a line saying that luck decides a dice game, so there are no levels. Against the computer the opponent is called "Bilgisayar", the bar says "Bilgisayar düşünüyor…" while it thinks (at least 0.45 s, so your own move lands first), there is no turn clock, and "New opponent" becomes "Seviye seç" (back to the levels). On a shared phone the bar shows Oyuncu 1 on the left and Oyuncu 2 on the right, the turn pill says "Sıra: Oyuncu 1", the result names the winner with the confetti, and "New opponent" becomes "Seçeneklere dön". The Snake and Ladders roll button waits until the last piece has finished moving. Touching the lobby starts the sound system, so the first move is not held up by it on a slow phone.

## 3. Shared components

| Component | Look and behaviour |
|---|---|
| `OrderBar` | Sticky top bar, described above. |
| `GameCard` | Library card: art tile, "1v1" or "Tek" (solo) tag, title, one-line description, "Oyna" (Play) button or a grey "Yakında". |
| `GameArt` | The game's square picture (Higgsfield illustration, WebP, §6.2). |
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

- Sounds are short ElevenLabs files (§6), played by `SoundBus` (`apps/web/src/lib/games/sound.ts`) at a low level (gain 0.22 on files levelled to -1 dBFS peak), never louder than the Ready ring. They load on the first tap in a game. Until a shared sound has loaded, or if it cannot load, a tone made in the browser plays instead, so a slow network never makes a game silent.
- The sound button in the order bar mutes game sounds; the choice is remembered on the phone. The Ready ring is separate and is never muted by the game button.
- Game sounds stop while the Ready card is up.
- A game's own sounds (e.g. `four-in-a-row/disc-drop`) are played by name and can be loaded early with `sound.preload([...])` when its board opens.

## 6. Generated assets

Approved by the founder on 16 December 2026 and generated the same day. Two takes of every item were made and one kept; the list of files, prompts and generation ids is in `apps/web/static/assets/games/ASSETS.md`.

| | Service | Items | Credits used |
|---|---|---|---|
| Sounds | ElevenLabs, eleven_text_to_sound_v3 | 23 sounds × 2 takes | about 64 ElevenLabs credits (with a 50 % launch discount) |
| Card pictures | Higgsfield, gpt_image_2_6 | 8 pictures × 2 takes | 16 Higgsfield credits (1 each) |

### 6.1 Sounds

Shared, used by every game, in `static/assets/games/audio/`:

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

Per game, in `static/assets/games/<game>/`, ready for when each game is built:

| Game | Sounds |
|---|---|
| Snake and Ladders | dice-roll, ladder-climb, snake-slide |
| Four in a Row | disc-drop |
| Snake | eat, crash |
| 2048 | merge |
| Memory Match | card-flip, pair-found |
| Minesweeper | reveal, flag, mine |
| Dots and Boxes | line, box |

All 23 files together are about 160 KB (2–15 KB each). The takes were picked by measurement (the take that starts straight away, without clipping), not by ear: **the founder should listen to them once on a phone** (§4 of `game-testing.md`, step 9) and say which to redo.

### 6.2 Card pictures

One square illustration per game in `static/assets/games/<game>/card-256.webp` and `card-512.webp` (3–18 KB each), shown in the library, the lobby and the "Play while you wait" card by `GameArt.svelte`. Flat style, Hop Orange and navy on cream, no text except the numbers on the 2048 tiles.

### 6.3 Adobe

Not used. If wanted later for polishing artwork, the Adobe connector needs a sign-in in Claude first.
