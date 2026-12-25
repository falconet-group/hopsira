// A two-player room that runs on this phone: no network, no server. Either against the
// computer (the guest is always seat 0) or two people taking turns on the same phone (then
// `you` is whoever's turn it is, so the board takes the tap from the person holding the phone).
// It produces the same RoomView as the server, so the board, the player bar and the result
// panel work unchanged. Who starts alternates each round.
import { rulesFor, type AnyTurnRules, type GameKey, type RoomView, type Seat } from '@hopsira/games';
import type { ConnectionStatus } from '@hopsira/realtime-client';
import type { GameRoom } from './room.svelte';

/** Picks the computer's move for a state. Resolves to a move the rules accept. */
export type Thinker = (state: unknown, me: Seat) => Promise<unknown>;

/** Never answer faster than this, so the guest sees their own move land first. */
const MIN_THINK_MS = 450;
const ME: Seat = 0;
const CPU: Seat = 1;

export class LocalRoom<S = unknown> implements GameRoom<S> {
  view = $state<RoomView<S> | null>(null);
  readonly conn: ConnectionStatus = 'open';
  readonly gone = false;
  busy = $state(false);
  error = $state<string | null>(null);
  readonly skew = 0;
  private rules: AnyTurnRules;
  private stopped = false;
  private rng = Math.random;

  /** With a thinker: against the computer. Without: two people on this phone. */
  constructor(
    readonly game: GameKey,
    private think: Thinker | null,
  ) {
    const rules = rulesFor(game);
    if (!rules) throw new Error(`no rules for ${game}`);
    this.rules = rules;
    this.newRound(1, ME, [0, 0]);
  }

  private get shared() {
    return this.think === null;
  }

  /** Who `you` is: the guest against the computer; on a shared phone, whoever moves next
   *  (Player 1 once the round is over, so the score reads Player 1 – Player 2). */
  private youFor(turn: Seat | null): Seat {
    return this.shared ? (turn ?? 0) : ME;
  }

  start() {
    this.stopped = false;
    this.maybeComputer();
  }

  stop() {
    this.stopped = true;
  }

  async move(move: unknown): Promise<boolean> {
    const v = this.view;
    if (!v || v.status !== 'playing' || this.busy || v.turn === null) return false;
    const seat = v.turn;
    if (!this.shared && seat !== ME) return false;
    const parsed = this.rules.moveSchema.safeParse(move);
    if (!parsed.success || this.rules.validate(v.state, parsed.data, seat)) {
      this.error = 'invalid_move';
      return false;
    }
    this.error = null;
    this.play(parsed.data, seat);
    this.maybeComputer();
    return true;
  }

  async rematch(): Promise<boolean> {
    const v = this.view;
    if (!v || v.status !== 'finished') return false;
    // The other side starts the next round, as on the server.
    const first: Seat = v.round % 2 === 1 ? CPU : ME;
    this.newRound(v.round + 1, first, v.wins);
    this.maybeComputer();
    return true;
  }

  async leave(): Promise<void> {
    this.stop();
  }

  private newRound(round: number, first: Seat, wins: [number, number]) {
    const now = new Date().toISOString();
    const player = { connected: true, orderReady: false, rematch: false };
    this.view = {
      roomId: this.shared ? 'local' : 'computer',
      game: this.game,
      kind: this.shared ? 'local' : 'computer',
      seq: (this.view?.seq ?? 0) + 1,
      status: 'playing',
      code: null,
      you: this.youFor(first),
      players: [{ ...player }, { ...player }],
      state: this.rules.initial(first, this.rng) as S,
      turn: first,
      turnEndsAt: null,
      pausedUntil: null,
      result: null,
      round,
      wins: [...wins],
      expiresAt: null,
      now,
    };
  }

  private play(move: unknown, seat: Seat) {
    const v = this.view!;
    const state = this.rules.apply(v.state, move, seat, this.rng) as S;
    const out = this.rules.outcome(state);
    const wins: [number, number] = [...v.wins];
    if (out?.winner !== undefined && out.winner !== null) wins[out.winner]++;
    const turn = out ? null : (this.rules.turn(state) as Seat);
    this.view = {
      ...v,
      seq: v.seq + 1,
      state,
      status: out ? 'finished' : 'playing',
      turn,
      you: this.youFor(turn),
      result: out ? { winner: out.winner, draw: out.draw, reason: out.draw ? 'draw' : 'win' } : null,
      wins,
      now: new Date().toISOString(),
    };
  }

  private async maybeComputer() {
    const v = this.view;
    if (!this.think || this.stopped || !v || v.status !== 'playing' || v.turn !== CPU || this.busy) return;
    this.busy = true;
    const started = Date.now();
    try {
      const move = await this.think(v.state, CPU);
      await new Promise((r) => setTimeout(r, Math.max(0, MIN_THINK_MS - (Date.now() - started))));
      // The guest may have left, or a new round begun, while the computer thought.
      if (!this.stopped && this.view?.seq === v.seq) this.play(move, CPU);
    } finally {
      this.busy = false;
    }
    // Dots and Boxes: a computer that closed a box moves again.
    this.maybeComputer();
  }
}
