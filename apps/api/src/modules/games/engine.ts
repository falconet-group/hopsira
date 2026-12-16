// The room engine: one place for matchmaking, private codes, turns, timers, disconnects,
// rematches and the Ready pause, for every two-player game. The server owns the game state;
// a phone only sends "I want this move" and the engine checks it with the game's rules.
// Rooms live in memory (one API process). Main roadmap phase 1 moves them to Redis.
import { randomBytes, randomInt } from 'node:crypto';
import {
  rulesFor,
  type AnyTurnRules,
  type EndReason,
  type GameErrorCode,
  type GameKey,
  type Outcome,
  type ServerRoomKind as RoomKind,
  type RoomResult,
  type RoomStatus,
  type RoomView,
  type Seat,
} from '@hopsira/games';
import type { Bus } from '../../lib/bus.ts';
import type { GuestIdentity } from './identity.ts';

export class GameError extends Error {
  constructor(
    public code: GameErrorCode,
    public status: number,
    public extra: Record<string, unknown> = {},
  ) {
    super(code);
  }
}

export interface EngineOptions {
  now?: () => number;
  rng?: () => number;
  /** Quick match: how long to look for an opponent. */
  matchWaitMs?: number;
  /** Private room: how long the code stays open. */
  privateWaitMs?: number;
  /** A waiting player whose page closed is dropped after this long (match, private). */
  waitingGoneMs?: { match: number; private: number };
  /** A player disconnected this long during a round loses it ("left"). */
  disconnectGraceMs?: number;
  /** After an order turns Ready the round pauses this long, then ends with no winner. */
  readyGraceMs?: number;
  /** A finished room stays open for a rematch this long. */
  finishedTtlMs?: number;
  /** A closed room is kept this long so both phones can read why it ended. */
  closedTtlMs?: number;
}

export interface MatchRecord {
  roomId: string;
  game: GameKey;
  kind: RoomKind;
  restaurantId: string;
  branchId: string;
  playerRefs: [string, string];
  winner: Seat | null;
  reason: EndReason;
  round: number;
  moves: number;
  startedAt: Date;
  endedAt: Date;
}

export type ReadyWatcher = (identity: GuestIdentity, onReady: () => void) => () => void;

interface SeatState {
  playerId: string;
  connections: number;
  disconnectedAt: number | null;
  orderReady: boolean;
  rematch: boolean;
  unwatch: () => void;
}

interface Room {
  id: string;
  code: string | null;
  kind: RoomKind;
  game: GameKey;
  rules: AnyTurnRules;
  restaurantId: string;
  branchId: string;
  seats: [SeatState, SeatState | null];
  status: RoomStatus;
  state: unknown;
  seq: number;
  round: number;
  firstSeat: Seat;
  wins: [number, number];
  turnEndsAt: number | null;
  pausedUntil: number | null;
  result: RoomResult | null;
  createdAt: number;
  expiresAt: number | null;
  endedAt: number | null;
  roundStartedAt: number;
  moves: number;
}

export const roomChannel = (roomId: string) => `room:${roomId}`;
const other = (s: Seat): Seat => (s === 0 ? 1 : 0);

export class RoomEngine {
  private rooms = new Map<string, Room>();
  private now: () => number;
  private rng: () => number;
  private o: Required<Omit<EngineOptions, 'now' | 'rng'>>;

  constructor(
    private bus: Bus,
    private watchReady: ReadyWatcher,
    private onRecord: (record: MatchRecord) => void,
    opts: EngineOptions = {},
  ) {
    this.now = opts.now ?? Date.now;
    this.rng = opts.rng ?? (() => randomInt(0, 2 ** 32) / 2 ** 32);
    this.o = {
      matchWaitMs: opts.matchWaitMs ?? 90_000,
      privateWaitMs: opts.privateWaitMs ?? 10 * 60_000,
      waitingGoneMs: opts.waitingGoneMs ?? { match: 15_000, private: 120_000 },
      disconnectGraceMs: opts.disconnectGraceMs ?? 30_000,
      readyGraceMs: opts.readyGraceMs ?? 60_000,
      finishedTtlMs: opts.finishedTtlMs ?? 5 * 60_000,
      closedTtlMs: opts.closedTtlMs ?? 2 * 60_000,
    };
  }

  /** Rooms in memory (tests and health checks). */
  get size() {
    return this.rooms.size;
  }

  // ── Lobby ──────────────────────────────────────────────────────────────────────

  /** "Find opponent": join the oldest waiting player at the same branch, or start waiting. */
  match(id: GuestIdentity, game: GameKey): RoomView {
    const rules = this.rulesOrThrow(game);
    this.guardBusy(id);
    this.leaveOpenRooms(id);
    const t = this.now();
    let found: Room | undefined;
    for (const r of this.rooms.values()) {
      const host = r.seats[0];
      if (r.status !== 'waiting' || r.kind !== 'match' || r.game !== game) continue;
      if (!this.sameBranch(r, id) || host.playerId === id.playerId) continue;
      // Skip a waiting page that has gone away (it opens its live connection right after asking).
      if (host.connections === 0 && t - r.createdAt > 5_000) continue;
      if (!found || r.createdAt < found.createdAt) found = r;
    }
    if (found) {
      this.seat(found, id);
      this.startRound(found);
      return this.view(found, 1);
    }
    return this.view(this.open(id, game, rules, 'match', null), 0);
  }

  /** "Play with a friend": a room with a 4-digit code that only works at the same branch. */
  createPrivate(id: GuestIdentity, game: GameKey): RoomView {
    const rules = this.rulesOrThrow(game);
    this.guardBusy(id);
    this.leaveOpenRooms(id);
    const used = new Set(
      [...this.rooms.values()].filter((r) => r.code && this.sameBranch(r, id)).map((r) => r.code),
    );
    if (used.size >= 9000) throw new GameError('rate_limited', 429, { retryAfter: 30 });
    let code: string;
    do code = String(randomInt(1000, 10000));
    while (used.has(code));
    return this.view(this.open(id, game, rules, 'private', code), 0);
  }

  joinByCode(id: GuestIdentity, code: string): RoomView {
    const room = [...this.rooms.values()].find(
      (r) => r.code === code && r.status === 'waiting' && this.sameBranch(r, id),
    );
    // A code from another branch looks exactly like a wrong code.
    if (!room) throw new GameError('not_found', 404);
    if (room.seats[0].playerId === id.playerId) return this.view(room, 0);
    this.guardBusy(id);
    this.leaveOpenRooms(id);
    this.seat(room, id);
    this.startRound(room);
    return this.view(room, 1);
  }

  // ── In the room ────────────────────────────────────────────────────────────────

  viewFor(roomId: string, id: GuestIdentity): RoomView | null {
    const room = this.rooms.get(roomId);
    const seat = room ? this.seatOf(room, id) : null;
    return room && seat !== null ? this.view(room, seat) : null;
  }

  move(roomId: string, id: GuestIdentity, seq: number, raw: unknown): RoomView {
    const { room, seat } = this.mine(roomId, id);
    const resync = () => ({ room: this.view(room, seat) });
    if (room.status !== 'playing') throw new GameError('not_playing', 409, resync());
    if (room.pausedUntil !== null) throw new GameError('paused', 409, resync());
    // A repeated or out-of-date request (double tap, retry) is refused, never applied twice.
    if (seq !== room.seq) throw new GameError('stale', 409, resync());
    const parsed = room.rules.moveSchema.safeParse(raw);
    if (!parsed.success) throw new GameError('invalid_move', 400, resync());
    const problem = room.rules.validate(room.state, parsed.data, seat);
    if (problem === 'not_your_turn') throw new GameError('not_your_turn', 409, resync());
    if (problem) throw new GameError('invalid_move', 400, { reason: problem, ...resync() });

    room.state = room.rules.apply(room.state, parsed.data, seat, this.rng);
    room.moves++;
    const outcome = room.rules.outcome(room.state);
    if (outcome) this.finishRound(room, outcome, outcome.draw ? 'draw' : 'win');
    else room.turnEndsAt = this.now() + room.rules.turnSeconds * 1000;
    this.bump(room);
    return this.view(room, seat);
  }

  rematch(roomId: string, id: GuestIdentity): RoomView {
    const { room, seat } = this.mine(roomId, id);
    if (room.status !== 'finished' || !room.seats[1]) throw new GameError('not_playing', 409, { room: this.view(room, seat) });
    room.seats[seat]!.rematch = true;
    if (room.seats.every((s) => s?.rematch)) this.startRound(room);
    else this.bump(room);
    return this.view(room, seat);
  }

  leave(roomId: string, id: GuestIdentity): void {
    const { room, seat } = this.mine(roomId, id);
    this.depart(room, seat);
  }

  /** A live connection from this player opened or closed. */
  connected(roomId: string, id: GuestIdentity, delta: 1 | -1) {
    const room = this.rooms.get(roomId);
    const seat = room ? this.seatOf(room, id) : null;
    if (!room || seat === null) return;
    const s = room.seats[seat]!;
    const was = s.connections > 0;
    s.connections = Math.max(0, s.connections + delta);
    s.disconnectedAt = s.connections === 0 ? this.now() : null;
    if (was !== s.connections > 0 && room.status !== 'closed') this.bump(room);
  }

  /** Timers: waiting expiry, turn time, disconnects, the Ready pause, cleanup. Runs every second. */
  tick() {
    const t = this.now();
    for (const room of [...this.rooms.values()]) {
      const gone = (s: SeatState | null) =>
        s !== null && s.connections === 0 && s.disconnectedAt !== null && t - s.disconnectedAt >= this.o.disconnectGraceMs;
      switch (room.status) {
        case 'waiting': {
          const host = room.seats[0];
          const goneMs = this.o.waitingGoneMs[room.kind];
          if (room.expiresAt !== null && t >= room.expiresAt) this.close(room, 'expired');
          else if (host.connections === 0 && host.disconnectedAt !== null && t - host.disconnectedAt >= goneMs)
            this.close(room, 'cancelled');
          break;
        }
        case 'playing': {
          if (room.pausedUntil !== null) {
            if (t >= room.pausedUntil) this.endRoom(room, { winner: null, draw: false }, 'order_ready');
            break;
          }
          const away = ([0, 1] as const).find((i) => gone(room.seats[i]));
          if (away !== undefined) this.endRoom(room, { winner: other(away), draw: false }, 'left');
          else if (room.turnEndsAt !== null && t >= room.turnEndsAt) {
            const late = room.rules.turn(room.state) as Seat;
            this.finishRound(room, { winner: other(late), draw: false }, 'timeout');
            this.bump(room);
          }
          break;
        }
        case 'finished':
          if (t - (room.endedAt ?? t) >= this.o.finishedTtlMs || gone(room.seats[0]) || gone(room.seats[1]))
            this.close(room);
          break;
        case 'closed':
          if (t - (room.endedAt ?? t) >= this.o.closedTtlMs) this.drop(room);
          break;
      }
    }
  }

  close(room: Room, reason?: EndReason) {
    if (room.status === 'closed') return;
    if (room.status === 'waiting' && reason) room.result = { winner: null, draw: false, reason };
    room.status = 'closed';
    room.code = null;
    room.turnEndsAt = null;
    room.pausedUntil = null;
    room.endedAt = this.now();
    this.bump(room);
  }

  // ── Internals ──────────────────────────────────────────────────────────────────

  private rulesOrThrow(game: GameKey): AnyTurnRules {
    const rules = rulesFor(game);
    if (!rules) throw new GameError('not_playable', 400);
    return rules;
  }

  private sameBranch(room: Room, id: GuestIdentity) {
    return room.restaurantId === id.restaurantId && room.branchId === id.branchId;
  }

  private seatOf(room: Room, id: GuestIdentity): Seat | null {
    if (room.seats[0].playerId === id.playerId) return 0;
    if (room.seats[1]?.playerId === id.playerId) return 1;
    return null;
  }

  /** A room this player sits in; anyone else gets "not found", never a hint it exists. */
  private mine(roomId: string, id: GuestIdentity): { room: Room; seat: Seat } {
    const room = this.rooms.get(roomId);
    const seat = room ? this.seatOf(room, id) : null;
    if (!room || seat === null) throw new GameError('not_found', 404);
    return { room, seat };
  }

  /** One round at a time per guest: finish or leave it before starting another. */
  private guardBusy(id: GuestIdentity) {
    for (const r of this.rooms.values()) {
      if (r.status === 'playing' && this.seatOf(r, id) !== null) throw new GameError('in_game', 409, { roomId: r.id, game: r.game });
    }
  }

  /** Starting something new cancels this guest's waiting rooms and leaves finished ones. */
  private leaveOpenRooms(id: GuestIdentity) {
    for (const r of [...this.rooms.values()]) {
      const seat = this.seatOf(r, id);
      if (seat !== null && (r.status === 'waiting' || r.status === 'finished')) this.depart(r, seat);
    }
  }

  private depart(room: Room, seat: Seat) {
    if (room.status === 'waiting') return this.close(room, 'cancelled');
    if (room.status === 'playing') {
      if (room.pausedUntil !== null) return this.endRoom(room, { winner: null, draw: false }, 'order_ready');
      return this.endRoom(room, { winner: other(seat), draw: false }, 'left');
    }
    if (room.status === 'finished') this.close(room);
  }

  private newSeat(id: GuestIdentity, roomId: string): SeatState {
    const s: SeatState = {
      playerId: id.playerId,
      connections: 0,
      disconnectedAt: null,
      orderReady: false,
      rematch: false,
      unwatch: () => {},
    };
    s.unwatch = this.watchReady(id, () => this.orderReady(roomId, s));
    return s;
  }

  private open(id: GuestIdentity, game: GameKey, rules: AnyTurnRules, kind: RoomKind, code: string | null): Room {
    const t = this.now();
    const roomId = randomBytes(16).toString('base64url');
    const room: Room = {
      id: roomId,
      code,
      kind,
      game,
      rules,
      restaurantId: id.restaurantId,
      branchId: id.branchId,
      seats: [this.newSeat(id, roomId), null],
      status: 'waiting',
      state: null,
      seq: 1,
      round: 0,
      firstSeat: 0,
      wins: [0, 0],
      turnEndsAt: null,
      pausedUntil: null,
      result: null,
      createdAt: t,
      expiresAt: t + (kind === 'match' ? this.o.matchWaitMs : this.o.privateWaitMs),
      endedAt: null,
      roundStartedAt: t,
      moves: 0,
    };
    this.rooms.set(roomId, room);
    return room;
  }

  private seat(room: Room, id: GuestIdentity) {
    room.seats[1] = this.newSeat(id, room.id);
  }

  private startRound(room: Room) {
    room.round++;
    room.firstSeat = room.round === 1 ? (this.rng() < 0.5 ? 0 : 1) : other(room.firstSeat);
    room.state = room.rules.initial(room.firstSeat, this.rng);
    room.status = 'playing';
    room.result = null;
    room.code = null;
    room.expiresAt = null;
    room.endedAt = null;
    room.pausedUntil = null;
    room.moves = 0;
    room.roundStartedAt = this.now();
    room.turnEndsAt = this.now() + room.rules.turnSeconds * 1000;
    for (const s of room.seats) if (s) Object.assign(s, { rematch: false, orderReady: false });
    this.bump(room);
  }

  private finishRound(room: Room, outcome: Outcome, reason: EndReason) {
    const t = this.now();
    room.status = 'finished';
    room.result = { winner: outcome.winner, draw: outcome.draw, reason };
    if (outcome.winner !== null) room.wins[outcome.winner]++;
    room.turnEndsAt = null;
    room.pausedUntil = null;
    room.endedAt = t;
    const [a, b] = room.seats;
    if (b) {
      this.onRecord({
        roomId: room.id,
        game: room.game,
        kind: room.kind,
        restaurantId: room.restaurantId,
        branchId: room.branchId,
        playerRefs: [a.playerId, b.playerId],
        winner: outcome.winner,
        reason,
        round: room.round,
        moves: room.moves,
        startedAt: new Date(room.roundStartedAt),
        endedAt: new Date(t),
      });
    }
  }

  /** Ends the round and the room in one step (someone left, or an order turned Ready). */
  private endRoom(room: Room, outcome: Outcome, reason: EndReason) {
    this.finishRound(room, outcome, reason);
    this.close(room);
  }

  private orderReady(roomId: string, seat: SeatState) {
    const room = this.rooms.get(roomId);
    if (!room || room.status === 'closed') return;
    seat.orderReady = true;
    if (room.status === 'waiting') return this.close(room, 'cancelled');
    if (room.status === 'playing' && room.pausedUntil === null) {
      room.pausedUntil = this.now() + this.o.readyGraceMs;
      room.turnEndsAt = null;
    }
    this.bump(room);
  }

  private drop(room: Room) {
    for (const s of room.seats) s?.unwatch();
    this.rooms.delete(room.id);
  }

  private bump(room: Room) {
    room.seq++;
    this.bus.publish(roomChannel(room.id), { seq: room.seq });
  }

  private view(room: Room, you: Seat): RoomView {
    const p = (s: SeatState | null) =>
      s && { connected: s.connections > 0, orderReady: s.orderReady, rematch: s.rematch };
    const iso = (n: number | null) => (n === null ? null : new Date(n).toISOString());
    return {
      roomId: room.id,
      game: room.game,
      kind: room.kind,
      seq: room.seq,
      status: room.status,
      code: room.status === 'waiting' && you === 0 ? room.code : null,
      you,
      players: [p(room.seats[0])!, p(room.seats[1])],
      state: room.state,
      turn: room.status === 'playing' && room.pausedUntil === null ? (room.rules.turn(room.state) as Seat) : null,
      turnEndsAt: iso(room.turnEndsAt),
      pausedUntil: iso(room.pausedUntil),
      result: room.result,
      round: room.round,
      wins: [...room.wins],
      expiresAt: iso(room.status === 'waiting' ? room.expiresAt : null),
      now: new Date(this.now()).toISOString(),
    };
  }
}
