# Games: multiplayer system

How two guests in the same venue play each other live. Code: `apps/api/src/modules/games/` and `apps/web/src/lib/games/room.svelte.ts`.

## 1. In plain words

1. A guest taps "Find opponent". The server looks for someone in the **same restaurant and same branch** who is waiting for the same game. If there is one, a room starts at once. If not, the guest waits up to 90 seconds.
2. Or a guest taps "Create code" and gets a 4-digit code to read out to a friend at the next table. The friend types it. Codes only work inside the same branch.
3. In the room, each phone sends its move to the server. The server checks it with the game's rules, applies it and tells both phones. A phone cannot cheat by sending a move out of turn or onto a taken square: the server refuses it.
4. Each move has a time limit (30 seconds in Tic-Tac-Toe). If it runs out, the late player loses the round.
5. If a phone drops off (tunnel, locked screen), the other player sees "Opponent away" and the game waits 30 seconds before giving the round to the player who stayed.
6. When either guest's order is Ready, the Ready card covers their game, the game pauses and the opponent is told. After 60 seconds the round ends with no winner.
7. After a round both can tap "Play again" (the other player starts this time), find a new opponent, or go back.

Nothing about a guest crosses to the other phone except "Rakip" (opponent), their mark, their score in this room and whether they are connected or their order is ready.

## 2. Why Server-Sent Events and not WebSockets

Spec 06 §7 and 11 §4.2 planned a WebSocket server. The games use the live connection the order screen already has instead: **Server-Sent Events (SSE) from the server to the phone, and an ordinary HTTP POST from the phone to the server for each move.**

- All eight games are turn-based or solo. A move every few seconds is far below what an HTTP request handles; nothing needs 60 messages a second.
- The SSE stack is already built and tested for the order screen: heartbeat, catching up after a gap, presence counting, a fallback to polling, recovery when the phone comes back from the background. Re-building all of that for WebSockets would add risk for no gain.
- SSE goes through the same `/api` proxy, the same Content Security Policy and the same hosting as today. WebSockets need extra proxy and load-balancer settings.
- A move as a POST gets normal HTTP status codes, rate limits and validation, which is easy to test and to read in logs.

If a later game needs fast two-way traffic (a real-time racing game, for example), a WebSocket can be added for that game alone. The room engine does not depend on the transport.

## 3. Rooms

A room is one match between two seats. It lives in the API's memory (`RoomEngine`).

| Status | Meaning | Ends when |
|---|---|---|
| `waiting` | Seat 0 is waiting for a quick match or a friend with the code. | Someone joins (→ `playing`); 90 s for a quick match or 10 min for a code (`expired`); the host's phone has been gone 15 s (quick match) or 120 s (code) (`cancelled`); the host cancels. |
| `playing` | A round is in progress. | Win, draw, timeout, a player leaves or stays disconnected 30 s (`left`), or the Ready pause runs out (`order_ready`). |
| `finished` | The round is over; the result and the running score are shown. | Both ask for a rematch (→ `playing`, new round); someone leaves; 5 min pass. |
| `closed` | Over for good. | The room is removed 2 min later. |

Every change raises the room's `seq` number by one and is announced on the event bus channel `room:<roomId>`. The phone always receives the **whole room as that player sees it** (`RoomView`), so catching up after a gap is a single message, never a replay of moves.

### Rules the engine enforces

- **Same venue only.** Quick match and codes are scoped to restaurant + branch. Tested with two test branches and two restaurants.
- **One game at a time.** A guest already playing a room gets `in_game` with that room's id, and the page reopens it.
- **No duplicate or stale moves.** Every move carries the `seq` the phone last saw. If the room has moved on, the server answers `stale` with the current room, and the phone redraws. A double tap cannot place two marks.
- **Only playable games.** A game marked `planned` cannot start (`not_playable`).
- **A waiting host whose phone is gone** (0 connections for over 5 s) is skipped by quick match, so nobody is matched with an empty chair.
- **Results are written once,** when a round ends, to `game_match`.

### Timing settings

All are options of `RoomEngine` (`EngineOptions`) so tests can shorten them.

| Setting | Default |
|---|---|
| Quick match wait | 90 s |
| Private code wait | 10 min |
| Waiting host gone | 15 s (quick) / 120 s (code) |
| Disconnect grace during a round | 30 s |
| Ready pause | 60 s |
| Finished room kept | 5 min |
| Closed room kept | 2 min |
| Turn time | per game (`turnSeconds`); Tic-Tac-Toe 30 s |

## 4. API

All paths start with `/api/v1/public/games/guest/:token`, where `:token` is the guest's order token. The server works out the player, restaurant and branch from the token; the phone never sends them.

| Method and path | Body | Answer | Rate limit (per player) |
|---|---|---|---|
| `POST /match` | `{ game }` | `RoomView` (waiting or playing) | 20 a minute, shared with `/rooms` and `/rematch` |
| `POST /rooms` | `{ game }` | `RoomView` with `code` | as above |
| `POST /rooms/join` | `{ code: "1234" }` | `RoomView` | 10 a minute (guessing a code is pointless) |
| `GET /rooms/:roomId` | | `RoomView` | |
| `GET /rooms/:roomId/stream` | | SSE: `room.state` events, each a full `RoomView`, id = `seq` | 30 opens a minute |
| `POST /rooms/:roomId/moves` | `{ seq, move }` | `RoomView` | 30 per 10 s |
| `POST /rooms/:roomId/rematch` | | `RoomView` | 20 a minute |
| `POST /rooms/:roomId/leave` | | `{ ok: true }` | |
| `POST /scores` | `{ game, score, durationMs, variant }` | 201 | 30 an hour; solo games only |

Errors are JSON `{ error: code, ... }`:

| Code | Status | When |
|---|---|---|
| `not_found` | 404 | Bad token, unknown room, wrong code, room of someone else |
| `not_playable` | 400 | Game is planned, not built |
| `invalid_move` | 400 | Move fails the schema or the rules (`reason` says which rule); includes the current room |
| `not_your_turn`, `stale`, `paused`, `not_playing` | 409 | Includes the current room so the phone can redraw |
| `in_game` | 409 | Includes `roomId` and `game` of the running room |
| `solo_only` | 400 | Score sent for a 1v1 game |
| `rate_limited` | 429 | `retry-after` header and `retryAfter` in the body |

## 5. Connection and presence

- The phone opens the room stream; the server counts open streams per seat. When a seat goes from 1 to 0 streams, the time is noted and the other player sees "Opponent away" after a few seconds (so a phone that is only reconnecting is not flagged).
- `@hopsira/realtime-client` does the following on the phone: load the room first, then stream; reconnect with backoff; poll if streaming keeps failing; re-load when the page comes back to the foreground. iPhone Safari often closes streams when the screen locks; the re-load on return and the 30-second grace cover that.
- The phone keeps the room id in `sessionStorage` (`hopsira.room.<token>.<game>`), so a reload puts the guest straight back in the game.
- Clock differences between phone and server are measured from each `RoomView.now` and used for the turn countdown.

## 6. The Ready alert during a game

The demo resolver watches each order's channel. When staff mark an order Ready:

1. The guest's own page shows the full-screen Ready card above the game ("YOUR ORDER IS READY", "Geliyorum", "Back to order"). Game sounds are silenced; the ring plays.
2. The room is paused (`pausedUntil` = now + 60 s) and the opponent's bar says the other order is ready.
3. If the guest leaves, the opponent wins by `left`. If 60 s pass, the round ends `order_ready` with no winner.

Guests whose order was completed more than 10 minutes ago can no longer start games.

## 7. Limits today and what changes in phase 1

- Rooms live in one API process. Two API processes would not see each other's rooms, and a restart ends running games. Phase 1 moves rooms and the bus to Redis; the engine's interface stays the same.
- The resolver only knows demo orders. Phase 1 adds a resolver for real venue orders; the routes and engine do not change.
