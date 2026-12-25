# Games: testing

What is tested automatically, how to run it, and the checks only a person with real phones can do.

## 1. Automatic tests

| Where | Tool | Count | What they prove |
|---|---|---|---|
| `packages/games/test/tic-tac-toe.test.ts` | Vitest | 5 | Wins on all 8 lines, draws, refused moves (taken cell, wrong turn, after the end), only cells 0–8 accepted, and a property test: 300 seeded random games always end in a consistent win or draw. |
| `packages/games/test/dots-and-boxes.test.ts` | Vitest | 8 | A 4 × 4 board with 40 lines; which boxes sit beside each line; the turn passes after a plain line and stays after closing a box; one line closing two boxes; refused moves (wrong turn, drawn line, off the board, after the end); only {kind, index} accepted; 300 seeded random games always end after 40 lines with 16 boxes and the right winner or a draw. |
| `packages/games/test/four-in-a-row.test.ts` | Vitest | 12 | Discs fall to the lowest free cell; wins across, down and on both diagonals; exactly four cells marked when a line is longer; a full-board draw; refused moves (wrong turn, full column, after the end); only columns 0–6 accepted; 300 random games end consistently with no floating discs. Computer: takes a win, blocks the other player's win, always plays a legal column at every level, Zor beats a random player at least 19 times in 20, and thinks in well under 1.5 s. |
| `packages/games/test/snake.test.ts` | Vitest | 10 | Start position; one cell a step; eating grows, scores and puts food on a free cell; turns, reversing ignored, two quick turns kept; a wall ends the game unless walls wrap; hitting itself ends it but following its own tail does not; speed-up every 5 points with a floor; board size 12–18 with cells of at least 20 px; food only on free cells; 300 random games never overlap, leave the board or lose a cell. |
| `packages/games/test/memory-match.test.ts` | Vitest | 9 | Every picture on exactly two cards at each level; the shuffle puts every picture in a given spot about equally often; a pair stays up and counts one move; a miss stays up until hidden; a third tap hides a missed pair and turns the new card; matched, face-up and off-board cards are ignored; the last pair ends the game; 200 random players always finish; a saved game reads back face down and a broken one is refused. |
| `packages/games/test/minesweeper.test.ts` | Vitest | 10 | Board sizes and neighbours; the first tap never hits a mine, its neighbours are clear, the right number of mines is laid and an area opens (every level, 120 seeds); numbers count diagonals; an empty square opens its area up to the numbers but not flagged squares; a mine ends the game and nothing moves after; flags only on closed squares, guard them and count down; a number with matching flags opens the rest, a wrong flag goes off; opening every safe square wins and flags every mine; 200 random players who only open safe squares always win; a saved game reads back and broken or finished ones are refused. |
| `packages/games/test/2048.test.ts` | Vitest | 11 | Two starting tiles of 2 or 4; about one new tile in ten is a 4; slides in all four directions; merges once a move with the pair nearest the wall first (2 2 2 2 → 4 4, 4 4 8 → 8 8); points equal the merged tiles and the move reports what slid where with new ids; a tile keeps its id while sliding; one tile added only when something moved; a full board with no equal neighbours ends the game; 2048 is reported once and play goes on; a long random game keeps the total right until no move is left; a saved game reads back and a broken one is refused. |
| `packages/games/test/snake-and-ladders.test.ts` | Vitest | 8 | Zig-zag numbering from the bottom left; ladders go up, snakes go down, nothing chains or sits on 1 or 100; both start off the board and the turn passes after each roll; the die shows 1–6 and nothing else; ladders climb and snakes slide; reaching or passing 100 wins and stops play; out-of-turn rolls and any move that is not a plain roll are refused; 500 random games all end with one winner on legal squares, about 40 rolls on average. |
| `packages/games/test/computer-opponents.test.ts` | Vitest | 9 | Tic-Tac-Toe: Zor never loses against every possible game an opponent could play, whoever starts; Orta takes a win and blocks one; every level plays the last free cell; Orta beats Kolay far more often than it loses. Dots and Boxes: Orta and Zor take a box they can close and never draw a third side while a safe line exists; Zor, forced to give boxes away, gives the fewest; Zor leaves the last two boxes of a chain to keep control while Orta takes them; Zor beats Orta and Orta beats Kolay most of the time. |
| `packages/games/test/util.test.ts` | Vitest | 6 | The game list (eight games, four of each mode), the stopwatch pauses, best scores per game and variant, blocked storage, seeded random numbers repeat, clock formatting. |
| `apps/api/test/games.test.ts` | Vitest + the real API in memory | 17 | Matchmaking only inside the same branch and restaurant; planned games refused; cancel and expiry; private codes (and the same code refused from another branch); code guessing rate-limited; move checks, stale moves, a win saved in `game_match`; rematch swaps who starts; one game at a time; leaving and turn timeout; disconnect grace; the Ready pause ending in `order_ready`; real demo guests with staff pressing Ready; the room stream; solo scores; a full Dots and Boxes round (box keeps the turn, all 16 boxes, result saved with 40 moves); a Four in a Row round (a full column refused, four across wins); a full Snake and Ladders round (out-of-turn rolls and a phone sending its own number refused, every die 1–6, the piece where the server says, result saved with the right number of rolls); solo games are refused by the server. |
| `tests/e2e/games.spec.ts` | Playwright, Chrome, Pixel 7 size | 4 | Two real browser pages: library shows all 8 games playable, none marked "Yakında", and Minesweeper opens from its own link and back-to-order works; quick match, play to a win, rematch, reload puts you back in the game; cancel search, private code, wrong code; Ready during a game shows "YOUR ORDER IS READY" over the board, the opponent is told, and "back to order" keeps the alert. |
| `tests/e2e/dots-and-boxes.spec.ts` | Playwright, Chrome, Pixel 7 size | 1 | Two phones play Dots and Boxes from the library to the end: out-of-turn taps do nothing, closing a box scores it on both phones and shows "Kutu senin, bir daha!", a plain line passes the turn, and both see the right result when all 16 boxes are taken. |
| `tests/e2e/snake-and-ladders.spec.ts` | Playwright, Chrome, Pixel 7 size | 1 | Two phones (one with reduced motion) play a whole round: both start off the board, the waiting phone cannot roll, the die and the piece agree on both phones, the note says who rolled, and the round ends with one "Kazandın!", one "Kaybettin" and the winner on 100. No page errors. |
| `tests/e2e/memory-match.spec.ts` | Playwright, Chrome, Pixel 7 size | 3 | Memory from the library: Orta has 16 cards, Kolay 12, Zor 20; a miss shows both, counts a move and turns back by itself; a pair stays up and is announced as found; the clock runs; the game, moves and found pairs survive going back to the order screen; "Yeni oyun" asks first. Finding every pair on Kolay ends with "Hepsini buldun!", "6 hamle" and "Yeni rekor!"; a finished game is not brought back; each level has its own best. The Ready alert stops the clock and taps. No page errors. |
| `tests/e2e/minesweeper.spec.ts` | Playwright, Chrome, Pixel 7 size | 3 | Minesweeper from the library: Kolay has 64 squares, Orta 99, Zor 126; the first tap is safe with its neighbours and opens an area; Bayrak mode flags and unflags; a right click flags and a flagged square does not open; holding flags without opening; F flags and arrows move; the clock runs; field, flags and time survive going back to the order screen; "Yeni oyun" asks first. Clearing the field ends with "Tarlayı temizledin!", the time and "Yeni rekor!"; a finished game is not brought back; a mine ends with "Mayına bastın!", the hit square marked and the other 9 mines shown, best unchanged; each level has its own best. The Ready alert stops the clock and taps. No page errors. |
| `tests/e2e/2048.spec.ts` | Playwright, Chrome, Pixel 7 size | 4 | 2048 from the library: two starting tiles; an arrow key merges 2 + 2 for 4 points and the best; a swipe moves tiles; the game survives going back to the order screen; "Yeni oyun" asks "Emin misin?" first. Making 2048 shows the banner, moves wait until "Devam et". No moves left shows "Hamle kalmadı", the score and "Yeni rekor!", and "Yeniden oyna" starts at once. No moves while the Ready alert shows. No page errors. |
| `tests/e2e/snake.spec.ts` | Playwright, Chrome, Pixel 7 size | 3 | Snake from the library: board size on a phone, start, W and arrow keys (a reverse is ignored), a swipe, pause holds the snake still, a wall ends the game with the score and best, the arrow-pad option shows four buttons, turns the snake and is remembered. A small in-page player eats at least 3 times: the snake grows, "Yeni rekor!" shows, the best survives a reload and "go through walls" keeps its own best. A hidden page and the Ready alert both pause it. No page errors. |
| `tests/e2e/same-phone.spec.ts` | Playwright, Chrome, Pixel 7 size | 5 | Tic-Tac-Toe on one phone: Oyuncu 1 and Oyuncu 2 in the bar, "Sıra: Oyuncu N" after each tap, "Oyuncu 1 kazandı!", round 2 starts with Oyuncu 2, leaving returns to the lobby, no page errors. Tic-Tac-Toe against Zor plays to a loss or draw, never a win. Dots and Boxes on one phone (names, turn) and against Orta (it answers). Four in a Row on one phone: disc colour follows the turn. Snake and Ladders: no level buttons and a note why, the computer rolls after the guest, and on one phone Oyuncu 2 can roll only after Oyuncu 1's piece has moved. |
| `tests/e2e/four-in-a-row.spec.ts` | Playwright, Chrome, Pixel 7 size | 2 | Two phones play to four in a column: out-of-turn taps do nothing, discs land at the bottom, the winning four are marked. Against the computer: the levels show for Four in a Row and not for Snake and Ladders, no turn clock, "Bilgisayar düşünüyor…" while it thinks, it answers, the round plays to the end, rematch lets the computer start, leaving returns to the lobby, no page errors, and the thinking ran in a Web Worker. |

Timers in the API tests use a fake clock passed to `RoomEngine`, so a 90-second wait takes no real time.

## 2. Running them

In Git Bash, with pnpm 9 on the path (`export PATH="/d/Tools/pnpm/node_modules/.bin:$PATH"`):

```bash
pnpm --filter @hopsira/games test        # rules
pnpm --filter @hopsira/api test          # API, includes games.test.ts
pnpm -r --if-present check               # TypeScript and Svelte checks
pnpm build                               # needed before the browser tests
E2E_WEB_PORT=3200 E2E_API_PORT=3201 pnpm exec playwright test
```

The browser tests start their own web and API servers. The ports default to 3100/3101; set `E2E_WEB_PORT` and `E2E_API_PORT` to keep clear of other servers (3000/3001 are used by the landing-page work).

To refresh the pictures in `docs/games/screenshots/`:

```bash
GAME_SHOTS=1 E2E_WEB_PORT=3200 E2E_API_PORT=3201 pnpm exec playwright test games-screenshots
```

## 3. What every new game must add

- Rules tests: every way to win, draw and refuse; immutability; a random-play property test that the game always ends legally.
- For 1v1 games, one API test that plays a full round through the HTTP routes.
- One browser test: open from the library, play to an end, see the result.
- A check that the Ready card still appears over it (one shared test covers the shell; add one if the game takes over the screen in a new way, e.g. full-screen canvas).

## 4. Real-phone checklist (founder)

Needs two phones: an iPhone with Safari and an Android phone with Chrome. Use the demo: open the Hopsira demo on a computer, create two orders, and open each order's guest link on one phone (scan the QR).

| # | Do | Expect |
|---|---|---|
| 1 | On both phones tap "Play while you wait", then Tic-Tac-Toe, then "Find opponent". | Both see "Opponent found" within a couple of seconds. |
| 2 | Play a full round. | Marks appear on both phones within about a second; you cannot tap on the other player's turn. |
| 3 | Wait without moving. | The countdown runs; the last 5 seconds tick; at 0 the waiting player wins. |
| 4 | Lock one phone for 10 seconds, unlock. | The other phone shows "Opponent away", then the game continues where it was. |
| 5 | Lock one phone for over 30 seconds. | The other player wins (opponent left). |
| 6 | In the middle of a round, mark one order Ready on the staff screen. | That phone rings and shows "YOUR ORDER IS READY" over the game; the other phone says the opponent's order is ready. |
| 7 | Tap "Back to order" on the ringing phone. | The order screen with the Ready card; the ring continues until "Geliyorum". |
| 8 | Create a code on one phone, type it on the other. | They join. A wrong code says it was not found. |
| 9 | Turn on sound, play a round and listen: tap, your move, opponent move, match found, win/lose/draw, the last-seconds tick. Then mute with the speaker button. | Every sound is soft and fits; none is harsher or louder than the Ready ring. After muting, game sounds stop; the Ready ring still rings. |
| 10 | Switch the page to Arabic. | Layout mirrors; text fits; no cut-off buttons. |
| 11 | Turn on "Reduce motion" (iPhone: Accessibility → Motion). | Marks appear without animation, no confetti. |
| 12 | Play on mobile data instead of Wi-Fi. | Same as 2. |
| 13 | On one phone open each 1v1 game, tap "İki kişi, tek telefon" and play a round passing the phone. | The bar says whose turn it is by name; only one move per turn; the result names the winner. |
| 14 | Turn on airplane mode, then play each 1v1 game against the computer on Kolay and on Zor. | It answers within about a second with no network; Zor is clearly harder; Tic-Tac-Toe on Zor cannot be beaten. |

Write down the phone model, browser and any step that failed, and put it in `game-development-status.md` under "Known bugs".
