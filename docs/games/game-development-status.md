# Games: development status

Last updated: 17 December 2026. Branch `claude/games-platform-cb1ae2`, pull request #1.

## Summary

| Phase | What | State |
|---|---|---|
| 1 | Inspection | Done (report below) |
| 2 | Shared game platform: library, launcher, shell, registry, multiplayer engine | Done, tested. Tic-Tac-Toe built early as the reference game that proves the platform end to end |
| 3 | Snake and Ladders, Four in a Row, Snake | Done. All three were new builds (see §1.2). Four in a Row also plays against the computer |
| 4 | 2048, Memory Match, Minesweeper | Done |
| 5 | Tic-Tac-Toe polish, Dots and Boxes | Done. Both playable 1v1 with ElevenLabs sounds and Higgsfield card art |
| 6 | Integration with order tracking | Core done in phase 2 (order bar, Ready takeover over games, back to order). Real-venue sessions wait for phase 1 of the main roadmap |
| 7 | QA on real phones | Not started |

## Games

| Game | Mode | State |
|---|---|---|
| Tic-Tac-Toe | 1v1, same phone and computer | **Playable.** Matchmaking, private code, turn timer, rematch, disconnect handling, Ready mid-game, ElevenLabs sounds. Against the computer: Zor plays perfectly and never loses, Orta wins or blocks one move ahead and sometimes slips, Kolay mostly plays anywhere |
| Four in a Row | 1v1, same phone and computer | **Playable.** 7 × 6, 30 s a move; quick match, friend code, rematch, Ready handling as the other 1v1 games. Against the computer: Kolay, Orta, Zor (looks 2, 4 or 6 moves ahead), thinks in a Web Worker, needs no network, no turn clock |
| Snake and Ladders | 1v1, same phone and computer | **Playable.** 10 × 10 board, 9 ladders and 8 snakes; the server rolls the die so no phone can pick its number; reaching or passing 100 wins (no exact roll) and no extra roll on a 6, so a round is about 40 rolls in all; 20 s a roll; same matchmaking, codes, rematch and Ready handling as the other 1v1 games. Against the computer without levels: the die decides every move, so levels would mean nothing, and the lobby says so |
| Snake | Solo | **Playable.** Runs on the phone, no network. Swipe, arrow keys or WASD, optional on-screen arrows; faster every 5 points; walls end the game unless "go through walls" is ticked; best score kept on the phone for each wall rule; pauses for the Ready alert and when the page is hidden |
| 2048 | Solo | **Playable.** Runs on the phone, no network. 4 × 4, swipe, arrow keys or WASD; tiles slide and merge with short animations; reaching 2048 shows a banner and the game can go on; best score and the game in progress kept on the phone; "New game" asks once more before throwing points away; takes no moves while the Ready alert shows |
| Memory Match | Solo | **Playable.** Runs on the phone, no network. Kolay 6 pairs, Orta 8, Zor 10; cards show ten brand shapes (the venue's own product photos once venues can upload them); a missed pair turns back by itself or on the next tap; moves and a clock that stops for the Ready alert; fewest moves kept per level; the game in progress kept on the phone |
| Minesweeper | Solo | **Playable.** Runs on the phone, no network. Kolay 8 × 8 with 10 mines, Orta 9 × 11 with 18, Zor 9 × 14 with 28; the first tap is always safe and opens an area; flag by holding a square, by the Bayrak switch, by right click or F; a flagged square cannot be opened by a slip; tapping a number with its flags set opens the rest; a clock that stops for the Ready alert; fastest clear kept per level; the game in progress kept on the phone |
| Dots and Boxes | 1v1, same phone and computer | **Playable.** 4 × 4 boxes, 20 s a move, closing a box gives another turn; same matchmaking, codes, rematch and Ready handling as Tic-Tac-Toe. Against the computer: Orta takes every box it can and avoids drawing a third side, Zor also gives away the fewest boxes when it must and keeps control at the end (it won 139 of 200 test games against Orta, 22 drawn), Kolay misses boxes and draws almost anywhere |

Every 1v1 game can also be played by **two people on one phone** ("İki kişi, tek telefon"): they take turns, the bar says "Sıra: Oyuncu 1" or "Oyuncu 2", and the result names the winner ("Oyuncu 1 kazandı!"). No network, no turn clock, not remembered across a reload.

## Tests

131 automatic game tests pass: 88 rules and computer-opponent tests (`packages/games`), 17 API tests (`apps/api/test/games.test.ts`), 26 browser tests (`tests/e2e/games.spec.ts`, `2048.spec.ts`, `memory-match.spec.ts`, `minesweeper.spec.ts`, `dots-and-boxes.spec.ts`, `four-in-a-row.spec.ts`, `same-phone.spec.ts`, `snake.spec.ts`, `snake-and-ladders.spec.ts`). The existing demo and landing browser tests still pass with the guest page rebuilt as a layout. Details and the real-phone checklist: `game-testing.md`. Screenshots: `screenshots/`.

## Known bugs

None open. Not yet tested on real phones.

## Pending integrations

- Real venues, branches and order tokens (main roadmap phase 1). Until then every guest belongs to the demo venue, so matchmaking pairs any two demo guests. Branch isolation is enforced and tested at the server with two test branches.
- Redis for rooms and the event bus (main roadmap phase 1). Rooms live in the API process's memory: one API process only, and a restart ends running games.
- Memory Match card photos: spec 11 §5 wants the venue's own product photos on the cards. Venues cannot upload photos yet (main roadmap), so every venue gets the brand shapes for now.

## Required manual actions (founder)

1. Listen to the game sounds once on a phone and say which, if any, to redo. They were generated and picked by measurement, not by ear (`game-design-system.md` §6, files listed in `apps/web/static/assets/games/ASSETS.md`).
2. Real-phone test of Tic-Tac-Toe on two phones (iPhone Safari, Android Chrome) using `game-testing.md` §4.
3. Decide whether a guest whose order is Ready may keep playing (current rule: the game pauses, the takeover covers it, the opponent gets 60 seconds, then the match ends with no winner).

## Technical limitations

- Rooms are in memory (see above).
- Solo scores sent to the server are reported by the phone and cannot be verified; they are stored marked `verified = false` and must not feed prize leaderboards.
- iPhone Safari may close the live connection when the screen locks; the page re-fetches the room when it is opened again, and the 30-second disconnect grace covers short gaps.

## Next tasks

1. Phase 3 is done: Four in a Row, Snake, Snake and Ladders. Every 1v1 game now also plays on one shared phone and against the computer.
2. Snake: the spec asks for 60 fps on a mid-range Android (a Playwright trace with the CPU slowed 4 times). Not measured yet; the board is one canvas redrawn only when the snake moves, so it should be light.
3. Phase 4 is done: 2048, Memory Match, Minesweeper. All eight games in the brief are playable.
4. Sounds and card art for every game already exist.

---

## 1. Phase 1 inspection report (16 December 2026)

### 1.1 Technology stack

- pnpm 9 monorepo, Node 24, TypeScript strict.
- `apps/api`: Fastify 5, zod validation, Drizzle ORM. Postgres in production; PGlite (Postgres compiled to WebAssembly) on this PC when `DATABASE_URL` is empty.
- `apps/web`: SvelteKit 2 with Svelte 5 runes, adapter-node, a small `server.js` that serves the site and passes `/api/*` to the API on the same origin.
- Shared packages: `contracts` (zod schemas), `db` (schema and migrations), `i18n` (five languages, Turkish is the source), `ui` (design tokens), `realtime-client` (resilient live-update follower).
- Tests: Vitest for the API, Playwright in the installed Chrome for the browser.

### 1.2 Existing game implementations

There are **no playable games** in the repository. The brief says Snake and Ladders, Four in a Row and Snake exist; they do not:

- `apps/web/src/lib/components/showcase/MiniBoard.svelte` draws a fixed Four in a Row position inside the iPhone illustration on the landing page. Its own comment says "Not a playable game".
- `showcase/GameView.svelte` and `VenueScreen.svelte` show game tiles as pictures with a "Yakında" badge.
- No Snake and Ladders code or text exists anywhere.

So all eight games are new builds. Nothing existing is rewritten.

### 1.3 Existing multiplayer capabilities

None for games. What exists and is reused:

- Server-Sent Events (SSE) with a heartbeat, `Last-Event-ID` replay and per-order presence counting (`apps/api/src/lib/sse.ts`, `modules/demo/routes.ts`).
- An in-memory event bus behind an interface that phase 1 swaps for Redis (`lib/bus.ts`).
- A sliding-window rate limiter (`lib/rate-limit.ts`).
- 192-bit random tokens, stored only as SHA-256 hashes (`lib/tokens.ts`).
- `@hopsira/realtime-client`: fetch state first, then stream; re-sync on return to the foreground; backoff; polling fallback.

No WebSocket server exists. Spec 06 §7 and 11 §4.2 planned one; see `multiplayer-system.md` §2 for why the games use the existing SSE stack instead.

### 1.4 Customer QR page integration

- The only guest page is the demo: `apps/web/src/routes/demo/o/[token]/+page.svelte`. It follows a sandbox order over SSE, unlocks sound and Wake Lock with one tap, rings and shows the full-screen Ready card (`Takeover.svelte`), and opens the Google review link on "Geliyorum".
- There are no real venues, branches, guest accounts or POS yet (main roadmap phase 1 and later). The guest's identity is the order token in the URL.
- Authentication: none for guests (by design, spec 12). Staff use a separate staff token for the demo.

### 1.5 Design system

- Tokens in `packages/ui/src/tokens.css`: Hop Orange `#ff5a20`, dark navy ink `#14143c`, paper and stone greys, success/warning/danger, Manrope 500–800, 4-px spacing scale, 20/32-px radii, pill buttons, a focus ring.
- Shared classes in `apps/web/src/lib/global.css`: `.btn` variants, `.pill`, `.label`, a global reduced-motion rule.
- Brand kit in `brand/` (one-word logo, the hopping dot). The website moved to navy; the brand kit still says black.
- Five languages; Arabic is right to left with Western digits.

### 1.6 Missing infrastructure (before this work)

Game registry and launcher; game shell with order bar and pause; rooms, matchmaking and moves on the server; a server-authoritative rules interface; score and match-result storage; game sounds; game artwork; game text in five languages; game tests.

### 1.7 Proposed architecture

See `game-architecture.md` and `multiplayer-system.md`. In one paragraph: a new `packages/games` holds the game list and every game's pure rules (shared by phone and server); the API gets a `games` module with an in-memory room engine, same-branch matchmaking, private 4-digit codes, server-checked moves, turn timers, disconnect handling and result storage; the web app's guest page becomes a layout that keeps the order connection, sound and Ready alert alive while the guest moves between the order screen, the game library and a game.

### 1.8 Stages

As in the brief, with one change: Tic-Tac-Toe (brief phase 5) was built inside phase 2, because the multiplayer engine cannot be tested end to end without one real game and Tic-Tac-Toe is the smallest.

### 1.9 External services and manual actions

- **ElevenLabs** (game sounds) and **Higgsfield** (card artwork): both cost credits. A list with what each asset is for is in `game-design-system.md` §6; generated on 16 December 2026 after the founder approved it.
- **Adobe** skills: the Adobe connector needs a sign-in in Claude before its tools work; not needed for phase 2.
- **Real phones**: the founders run `game-testing.md` §4 on an iPhone and an Android phone.
- **Redis and hosting**: main roadmap phase 1, already listed in `docs/STATUS.md`.
