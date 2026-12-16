// The contract every two-player game implements. Pure functions over plain data, so the same
// code runs on the server (which decides) and on the phone (which only draws).
import type { z } from 'zod';
import type { GameKey } from '../registry.ts';

export type Seat = 0 | 1;

export interface Outcome {
  winner: Seat | null;
  draw: boolean;
}

/** Random number in [0, 1). The server passes a crypto-backed source; tests pass a seeded one. */
export type Rng = () => number;

export interface TurnRules<S, M> {
  key: GameKey;
  /** Shape of a move as it arrives from a phone; anything else is refused before `validate`. */
  moveSchema: z.ZodType<M>;
  /** Time a player has for one move. */
  turnSeconds: number;
  /** `apply` uses the rng (a die), so a phone cannot show the result before the server sends it. */
  random?: boolean;
  initial(first: Seat, rng: Rng): S;
  /** Whose move it is. Only asked while `outcome` is null. */
  turn(state: S): Seat;
  /** null when the move is legal, otherwise a short error code. */
  validate(state: S, move: M, seat: Seat): string | null;
  /** Only called with a move `validate` accepted. Returns a new state. */
  apply(state: S, move: M, seat: Seat, rng: Rng): S;
  /** null while the game goes on. */
  outcome(state: S): Outcome | null;
}

// Rules are stored side by side in one table, so their state and move types are erased there.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyTurnRules = TurnRules<any, any>;
