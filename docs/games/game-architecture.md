# Games: architecture

How the mini-games are put together, in plain words first and then file by file.
Status of each game: `game-development-status.md`. Live play between two phones: `multiplayer-system.md`.

## 1. The idea in one picture

```
 guest phone (SvelteKit page)                         API (Fastify)
 ┌───────────────────────────────┐                    ┌──────────────────────────────┐
 │ /demo/o/[token]  (layout)     │  order SSE         │ demo module (orders, Ready)  │
 │  GuestSession: order, sound,  │◄───────────────────│                              │
 │  Ready alert, language        │                    │ games module                 │
 │   ├─ order screen             │  POST match/move   │  GuestResolver (who is this?)│
 │   ├─ games library            │───────────────────►│  RoomEngine (rooms, timers)  │
 │   └─ one game (lazy loaded)   │  room SSE          │  GameResults (database)      │
 │        uses rules from ───────┼◄───────────────────│   uses rules from            │
 └────────────────┬──────────────┘                    └──────────────┬───────────────┘
                  └──────────── packages/games (shared rules) ───────┘
```

- **One set of rules, used twice.** Each game's rules are plain TypeScript functions in `packages/games`. The server uses them to decide what is legal and who won. The phone uses the same functions to draw the board and to grey out moves that would be refused. The phone never decides a result.
- **The order comes first.** The guest page is a layout that owns the order connection, the sound and the Ready alert. Games are pages inside that layout, so the alert keeps working while someone plays. When the order is Ready the full-screen card covers the game, whatever the game is doing.
- **Games load only when opened.** Each game component is a separate bundle loaded on demand, so the order screen stays as light as it was.

## 2. Shared package: `packages/games`

| File | What it holds |
|---|---|
| `src/registry.ts` | The list of all eight games: key, solo or 1v1, `playable` or `planned`, build phase. Only games marked `playable` can be started; the server refuses the others (`not_playable`). |
| `src/rules/types.ts` | The `TurnRules` contract every 1v1 game implements (below). |
| `src/rules/tic-tac-toe.ts` | Tic-Tac-Toe rules. |
| `src/rules/four-in-a-row.ts` | Four in a Row rules: 7 × 6, discs fall, four in any line wins. |
| `src/rules/snake-and-ladders.ts` | Snake and Ladders rules: the board (ladders, snakes, zig-zag numbering) and a roll. The die is rolled inside `apply` with the server's random source, so a phone only says "roll". |
| `src/rules/snake.ts` | Snake rules: step, turn, eat, crash, speed for a score, board size for a screen width. Pure functions; the phone runs them, the server never sees a Snake game. |
| `src/rules/memory-match.ts` | Memory Match rules: three levels (6, 8 or 10 pairs on 3 × 4, 4 × 4 or 4 × 5 cards), a fair shuffle, turning cards, pair or miss, a third tap hiding a missed pair at once, the end, and reading a saved game back safely. |
| `src/rules/minesweeper.ts` | Minesweeper rules: three levels (8 × 8 with 10 mines, 9 × 11 with 18, 9 × 14 with 28; never more than 9 columns, so a square stays near 40 px on a phone), mines laid on the first open away from it and its neighbours, the numbers, an empty square opening its area, flags (a flagged square does not open), tapping a number whose flags match to open the rest, win and loss, and reading a saved game back safely. |
| `src/rules/game-2048.ts` | 2048 rules: slide, merge (each tile once a move, the pair nearest the wall first), score, the new 2 or 4, no moves left, reaching 2048, and reading a saved game back safely. Every tile keeps an id while it slides, and a move reports which tiles merged, which slid into a merge and which was added, so the screen can animate it. |
| `src/ai/tic-tac-toe-ai.ts` | Tic-Tac-Toe computer: Zor is a full search (it never loses), Orta wins or blocks one move ahead and plays a random cell 25 % of the time otherwise, Kolay takes a win only half the time and otherwise plays anywhere. |
| `src/ai/dots-and-boxes-ai.ts` | Dots and Boxes computer: Orta takes boxes and avoids third sides; Zor also gives away the fewest boxes when every line gives something, and at the end leaves the last two boxes of a chain to the other player when a long chain is still to come; Kolay misses 40 % of boxes and draws carelessly half the time. A move takes about 1 ms. |
| `src/ai/four-in-a-row-ai.ts` | The computer opponent: minimax with alpha-beta pruning; Kolay, Orta, Zor look 2, 4, 6 moves ahead, Kolay also plays a random column 30 % of the time. Pure, so it is unit-tested. |
| `src/rules/dots-and-boxes.ts` | Dots and Boxes rules: 4 × 4 boxes; the player who closes a box moves again (the engine just asks the rules whose turn it is). |
| `src/rules/index.ts` | `rulesFor(game)`: which rules belong to which key. |
| `src/protocol.ts` | The shapes the phone and the server exchange: `RoomView`, requests, error codes, end reasons. Checked with zod on the server. |
| `src/util.ts` | Seeded random numbers (for fair, repeatable dice and decks), a stopwatch, the local best-score store, clock formatting. |

### The `TurnRules` contract

A 1v1 turn-based game is five pure functions and a move schema:

| Part | Meaning |
|---|---|
| `initial(first, rng)` | The starting state; `first` is the seat that moves first. |
| `turn(state)` | Whose turn it is (seat 0 or 1). |
| `moveSchema` | zod schema of one move, e.g. `{ cell: 0..8 }`. Anything else is refused before the rules run. |
| `validate(state, seat, move)` | `null` if legal, otherwise a short code such as `cell_taken`. |
| `apply(state, seat, move)` | The new state. Never changes the old one. |
| `outcome(state)` | `null` while playing, otherwise winner or draw. |
| `turnSeconds` | How long a player has for one move. |

Adding a 1v1 game means writing these, adding the key to `VERSUS_RULES`, and marking it `playable` in the registry. The server engine needs no change.

Solo games (Snake, 2048, Memory, Minesweeper) run fully on the phone, inside the shared `SoloHost` component. Bests are kept on the phone. The server can store a finished score (`POST /scores`), but no solo game sends one yet.

## 3. Server: `apps/api/src/modules/games`

| File | Job |
|---|---|
| `identity.ts` | `GuestResolver`: turns the order token in the URL into a player (restaurant, branch, pseudonymous player id, order status). The demo version reads demo orders; the real one will read real orders in phase 1. A player id is a hash of the order id, so no name or phone number ever reaches the games. |
| `engine.ts` | `RoomEngine`: rooms, matchmaking, private codes, moves, timers, disconnects, rematch, the Ready pause. In memory. Explained in `multiplayer-system.md`. |
| `results.ts` | `GameResults`: writes finished matches and solo scores to the database and deletes rows older than 30 days. |
| `routes.ts` | The HTTP and SSE endpoints, with rate limits. |

`app.ts` creates the resolver, engine and results after the demo module, runs `engine.tick()` once a second (timers) and `purgeOld()` once an hour, and stops both when the server closes.

### Database tables (`packages/db`, migration `0001_games.sql`)

| Table | Holds | Personal data |
|---|---|---|
| `game_match` | One row per finished 1v1 round: game, restaurant, branch, both player refs, winner seat, end reason, number of moves, start and end time. | None. Player refs are hashes. |
| `game_score` | One row per finished solo game: game, variant, restaurant, branch, player ref, score, duration, `verified = false`. | None. |

Both are kept 30 days. They are enough for a "today in this venue" leaderboard later. Solo scores come from the phone and cannot be proved, so they are marked unverified and must not decide prizes.

## 4. Web: `apps/web/src/lib/games` and the guest routes

| Path | Job |
|---|---|
| `routes/demo/o/[token]/+layout.svelte` | Creates the `GuestSession`, keeps the order SSE open, rings and shows the Ready card on every page below it. On a game page the card also says "YOUR ORDER IS READY" and has a "back to order" button. |
| `routes/demo/o/[token]/+page.svelte` | The order screen, with a "Play while you wait" card. |
| `routes/demo/o/[token]/games/+page.svelte` | The library: 1v1 games, then solo games. Planned games are labelled "Yakında" and cannot be opened into a fake game. |
| `routes/demo/o/[token]/games/[game=game]/+page.svelte` | Opens one game. Unknown keys are a 404 (`params/game.ts`). |
| `session.svelte.ts` | `GuestSession`: order state, language, sound unlock, Ready ring, ETA. |
| `sound.ts` | `SoundBus`: short ElevenLabs sound files with a built-in tone as fallback, quiet by default, mute remembered, silent while the Ready card is up. |
| `room.svelte.ts` | `GameRoom`, what every screen needs from a room; `RoomClient`, a server room on the phone (fetch, follow the room SSE, send moves). A legal move shows on the tapping phone at once, worked out with the same rules as the server; the server's answer replaces that guess, and a refused move is taken back. Not for Snake and Ladders (`random: true`), where only the server knows the die. |
| `local-room.svelte.ts` | `LocalRoom`: a room that runs only on the phone, either against the computer (kind `computer`) or two people sharing the phone (kind `local`, where `you` is whoever's turn it is, so the board takes the tap). It builds the same `RoomView` as the server, so the board, player bar and result panel are shared. No turn clock; not remembered across reloads. A computer that closed a box moves again. |
| `seats.ts` | How the seats are named and ordered on screen: You/Opponent online, You/Computer, or Player 1/Player 2 on a shared phone. |
| `registry.ts` | Which game component to lazy-load for which key, which games have a computer opponent (all four 1v1 games) and which have no levels (Snake and Ladders), and each seat's mark and colour. |
| `components/` | Shared pieces: `OrderBar`, `GameCard`, `GameArt`, `Lobby`, `VersusBar`, `ResultPanel`, `VersusHost`. |
| `tic-tac-toe/TicTacToe.svelte` | The board for Tic-Tac-Toe. |
| `four-in-a-row/FourInARow.svelte` | The board for Four in a Row: navy frame, falling discs, ghost disc where yours will land, winning four hop. |
| `components/SoloHost.svelte` | Hosts any one-player game: loads it, tells it to stop while the Ready alert shows or the page is hidden, and passes the phone's storage for bests. |
| `snake-and-ladders/SnakeAndLadders.svelte` | The board for Snake and Ladders: squares, ladders and snakes drawn in SVG, the die, and the piece hopping square by square before it climbs or slides. |
| `memory-match/MemoryMatch.svelte` | Memory Match: cards are buttons that turn with a CSS 3D flip; a missed pair turns back after 0.9 s (or at once on the next tap); the clock starts with the first card and stops while the Ready alert shows or the page is hidden; best (fewest moves) kept per level; the game in progress and its time are kept on the phone. Every card says its number and shape to screen readers. |
| `memory-match/MemoryFace.svelte` | The ten card pictures: brand shapes in Hop Orange and navy that differ in outline, not only colour. Spec 11 §5 wants the venue's own product photos when it has some; venues cannot upload photos yet, so the shapes are used everywhere for now. |
| `minesweeper/Minesweeper.svelte` | Minesweeper: the game, the mode switch (Aç / Bayrak), the clock (starts with the first square, stops while the Ready alert shows or the page is hidden), best time per level, the result panel, and the game in progress kept on the phone. |
| `minesweeper/MinesField.svelte` | The field: one set of pointer handlers for all squares. A tap opens (or flags in Bayrak mode); holding 0.38 s flags and the lift does not open; a right click flags; arrows move and F flags. Squares redraw only when they change, their content sits in its own fixed box, and animations change colour only, so a tap stays within a frame on a slow phone. Every square says its row, column and state to screen readers. |
| `minesweeper/MinesIcon.svelte` | The flag and the mine, drawn to match the game's card art. |
| `2048/Game2048.svelte` | 2048: swipe, arrow keys or WASD; tiles slide with a CSS transform (110 ms), merged tiles pop in where the pair met, a new tile grows in. The game in progress is kept on the phone (`hopsira.games.2048.game`), so leaving for the order screen loses nothing. "New game" asks once more when points would be lost. Starts the sound system on the first touch so the first merge sound does not hold up the move. |
| `snake/Snake.svelte` | Snake: times the steps with `requestAnimationFrame`, draws on one canvas every frame so the snake glides between squares (also through the walls with wrap on), swipe, keys and the optional arrow pad. The checkerboard is drawn once and copied. |
| `four-in-a-row/computer.ts`, `ai.worker.ts` | Runs the computer's search in a Web Worker; falls back to the main thread if the phone cannot start one. |
| `tic-tac-toe/computer.ts`, `dots-and-boxes/computer.ts` | The other computers run on the main thread: their searches take a few milliseconds. |
| `snake-and-ladders/computer.ts` | Nothing to choose: it waits until the guest's piece has finished moving, then rolls. |
| `dots-and-boxes/DotsAndBoxes.svelte` | The board for Dots and Boxes, with the box score and the "go again" note. |

`VersusHost` runs the whole 1v1 flow for any game: lobby → searching or code → match found → the game's own board → result → rematch or new opponent. A game's component only draws the board and sends moves.

Game text lives in its own catalogue, `packages/i18n/src/games/` (`@hopsira/i18n/games`), in the same five languages as the rest of the site.

## 5. Rules we keep

- The server decides every 1v1 result. The phone only shows it.
- No names, chat or photos between strangers. The opponent is "Rakip".
- Guests from different branches or restaurants never meet.
- The order screen and the Ready alert must keep working whatever a game does.
- A game that is not built says so. No fake buttons.
- Files stay under 500 lines.
