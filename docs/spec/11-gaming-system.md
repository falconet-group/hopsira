# 11 · Gaming system

Games make the wait worth looking at. They never block, hide or delay the order status or the Ready alert. [R §4.2]

## 1. Rules

| Rule | Tag |
|---|---|
| A new game is a new module; the shell, alert takeover, sound, scores and rooms are shared | R |
| Games load on demand; the tracking page never waits for a game bundle | P |
| Ready takes over the screen above any game; the game pauses | R |
| The order status stays visible in a slim bar at the top of every game | P |
| No free-text chat, no names, no avatars from guests | R (chat), P (names) |
| Same-device scores only; no global leaderboards with names | P |
| Each game bundle ≤ 40 KB gzipped, no external assets except our sound sprite | P |
| Works with touch, keyboard, and reduced motion | R §5 |

## 2. Framework

`packages/games/` exports a registry. Each game is a folder.

```ts
export interface GameModule {
  key: 'snake' | 'connect-four' | 'tic-tac-toe' | 'memory' | string;
  title: Record<Locale, string>;
  players: 1 | 2;
  minPlayers?: number;
  load(): Promise<{ mount(el: HTMLElement, ctx: GameContext): GameInstance }>;
}

export interface GameContext {
  locale: Locale;
  reducedMotion: boolean;
  sound: SoundBus;                 // shared, respects the guest's mute
  room?: RoomClient;               // two-player games only
  onScore(score: number): void;
  orderBar: { status: OrderStatus; number: number }; // read-only
}

export interface GameInstance {
  pause(): void;                   // called by the shell on Ready
  resume(): void;
  destroy(): void;
}
```

The shell owns: the order status bar, pause/resume, the Ready takeover, sound mute, exit. A game cannot render above the takeover (it lives in a lower stacking layer; the takeover is a top-level `dialog`). [P]

Two-player games implement a pure reducer shared by client and server:

```ts
export interface TurnRules<S, M> {
  initial(seed: number): S;
  validate(state: S, move: M, player: 0 | 1): boolean;
  apply(state: S, move: M, player: 0 | 1): S;
  result(state: S): { winner: 0 | 1 | null; draw: boolean } | null;
}
```

The server runs `validate` and `apply`; clients never decide outcomes. [P]

## 3. Snake (phase 3, after Four in a Row)

- Board: square grid sized to the viewport (min 12×12 cells, cells ≥ 20 px).
- Controls: swipe anywhere on the board; on-screen arrow pad option; arrow keys and WASD.
- Speed rises every 5 points; wall collision ends the game (option "walls wrap" off by default).
- Score, best score on this device, restart button. Sound: soft tick on eat, short tone on game over; all muted by the shared mute.
- Paused automatically when the page is hidden.
- Visual: brand colours; snake head is the orange dot, a nod to the logo. No generated art needed.

## 4. Four in a Row (phase 3, the headline game, D13)

The classic game the founders chose: a vertical grid of **7 columns × 6 rows**; players take turns dropping a disc into a column, it falls to the lowest free cell, and the first to line up **four in a row** horizontally, vertically or diagonally wins; a full board is a draw. [R D13]

### 4.0 Look and feel

- Hopsira's own look, not a copy of any boxed toy's design or name: frame in Ink (#111111) with round holes, discs in **Hop Orange** and **White** (white disc has a thin Stone ring so it reads on the paper background). [P]
- Colour is never the only cue: the white disc carries a small inner dot (the hopping dot from the logo), so colour-blind players can tell the pieces apart. [R §5, P]
- Touch: tap a column anywhere; a ghost disc shows where it will land; the disc drops with a short bounce (no bounce with reduced motion). Keyboard: ←/→ to choose, Enter or Space to drop.
- Winning four get an outline and a hop animation; sound: soft "clack" per drop, short jingle on win.
- Board fits a 360 px wide phone with cells ≥ 44 px; the order status bar stays on top.
- Computer opponent in three levels (Kolay, Orta, Zor: minimax depth 2, 4, 6 with randomness on Kolay), running in a Web Worker so the page never stutters. [P]

### 4.1 Matching

| Mode | How | Phase | Tag |
|---|---|---|---|
| **Play with a friend** | Guest A creates a room → 4-digit code + QR; guest B at the **same branch** joins by code or scan | 3 | P |
| **Play the computer** | Local minimax in a Web Worker (see 4.0), no network | 3 | P |
| Same-branch quick match | Pair two waiting guests at the same branch | Behind flag `games.matchmaking`, later | P |
| Wider matchmaking (city, all branches) | — | Not planned | P |

**Why same branch only:** guests are minutes from Ready, so latency and wait must be tiny; strangers across venues add moderation risk for no gain; at one branch a match is unlikely, so "play with your friend" is the main mode. [P, brief asked for a justified choice]

Play the computer is available to every guest from the first release; the friend room ships in the same phase. Joining a room requires an active guest session at that branch (any order state except Completed more than 10 minutes ago), so the code is useless outside the venue. [P]

### 4.2 Protocol (over the WebSocket, `06-api-design.md` §7)

| Message | From | Payload |
|---|---|---|
| `room.create` | client | `{ game: "connect-four" }` → `{ roomId, code }` |
| `room.join` | client | `{ code }` |
| `room.state` | server | `{ seq, state, turn, you: 0 or 1, players: [{connected, ready}] }` |
| `move` | client | `{ seq, column }` |
| `react` | client | `{ emoji: "👍" | "😮" | "😂" | "🔥" }` (preset set only) |
| `rematch` | client | `{}` |
| `room.end` | server | `{ reason: "win" | "draw" | "left" | "timeout" | "order_ready" }` |

Room state lives in Redis (`room:{id}`, TTL 30 min). A row in `game_room` records outcome for metrics only.

### 4.3 Edge cases

| Situation | Behaviour |
|---|---|
| A player's order becomes Ready | That player sees the takeover; both clients pause; the other sees "Rakibinin siparişi hazır" with "Bekle (60 s)" or "Bitir". After 60 s the room ends as `order_ready`, no winner |
| Disconnect | Opponent sees "Bağlantı bekleniyor" for 30 s; reconnecting resumes from `room.state`; after 30 s the game ends as `left` and the remaining player may play the computer |
| Turn timeout | 45 s per move; one warning at 30 s; timeout = forfeit |
| Rematch | Both press "Tekrar"; starting player alternates |
| Abuse | Emoji rate limit 1 per 2 s; no text input exists |

## 5. Proposed games (later)

- **Tic-tac-toe** (XOX): same room system, smallest possible module; good for kids. [P]
- **Memory match**: solo, cards show the venue's own product photos if available, otherwise brand shapes. [P]

## 6. Sound

Game sounds come from the shared sound sprite in `assets/audio/game/`, generated or sourced once, approved, compressed, reused; never generated per interaction. [R §8] Game sounds are always quieter than the Ready sound and stop instantly when the takeover starts.

## 7. Tests

- Reducer unit tests for every rule (win detection in all four directions, full board draw, invalid moves).
- Property test: random legal move sequences never produce an invalid state.
- End-to-end: two browser contexts join a room, play to a win, rematch; Ready mid-game pauses both.
- Performance: Snake keeps 60 fps on a mid-range Android (Playwright trace with CPU throttling ×4). [P]
