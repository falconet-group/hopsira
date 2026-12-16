// Snake and Ladders (Yılan ve Merdiven) for two, on a 10 × 10 board numbered 1 to 100 in a
// zig-zag from the bottom left. Both start off the board. On your turn you roll one die and move
// that many squares; the server rolls, so no phone can choose its number. Landing on the foot of
// a ladder climbs it, landing on a snake's head slides down it. To keep a round short while the
// guest waits, reaching or passing 100 wins (no exact roll needed) and there are no extra rolls.
import { z } from 'zod';
import type { Seat, TurnRules } from './types.ts';

export const SL_SIZE = 10;
export const SL_LAST = SL_SIZE * SL_SIZE;

/** Foot → top. */
export const LADDERS: Readonly<Record<number, number>> = {
  3: 22,
  8: 30,
  17: 44,
  28: 56,
  39: 61,
  51: 72,
  63: 84,
  71: 91,
  80: 99,
};
/** Head → tail. The layout was tuned by simulation: a round takes about 40 rolls in all. */
export const SNAKES: Readonly<Record<number, number>> = {
  27: 9,
  36: 15,
  47: 26,
  59: 40,
  66: 52,
  87: 68,
  94: 75,
  98: 83,
};

export interface SnakeAndLaddersMove {
  roll: true;
}

export interface SnakeAndLaddersRoll {
  seat: Seat;
  die: number;
  from: number;
  /** The square the die reached, before any ladder or snake. */
  landed: number;
  /** Where the piece ends the turn. */
  to: number;
  via: 'ladder' | 'snake' | null;
}

export interface SnakeAndLaddersState {
  /** Square of each player, 0 = not on the board yet. */
  pos: [number, number];
  next: Seat;
  /** The latest roll, so both phones can show the die and move the piece. */
  last: SnakeAndLaddersRoll | null;
  rolls: number;
}

/** Where a square sits on screen: row 0 is the top row. Square 1 is bottom left. */
export function squareCell(square: number): { row: number; col: number } {
  const i = square - 1;
  const fromBottom = Math.floor(i / SL_SIZE);
  const along = i % SL_SIZE;
  return { row: SL_SIZE - 1 - fromBottom, col: fromBottom % 2 === 0 ? along : SL_SIZE - 1 - along };
}

/** One roll from `from`: the square reached, then the end of a ladder or snake there. */
export function moveFrom(from: number, die: number): Omit<SnakeAndLaddersRoll, 'seat' | 'die' | 'from'> {
  const landed = Math.min(SL_LAST, from + die);
  if (LADDERS[landed] !== undefined) return { landed, to: LADDERS[landed]!, via: 'ladder' };
  if (SNAKES[landed] !== undefined) return { landed, to: SNAKES[landed]!, via: 'snake' };
  return { landed, to: landed, via: null };
}

export const snakeAndLadders: TurnRules<SnakeAndLaddersState, SnakeAndLaddersMove> = {
  key: 'snake-and-ladders',
  moveSchema: z.object({ roll: z.literal(true) }).strict(),
  turnSeconds: 20,
  random: true,

  initial: (first) => ({ pos: [0, 0], next: first, last: null, rolls: 0 }),

  turn: (s) => s.next,

  validate(s, _move, seat) {
    if (s.pos.includes(SL_LAST)) return 'game_over';
    if (seat !== s.next) return 'not_your_turn';
    return null;
  },

  apply(s, _move, seat, rng) {
    const die = 1 + Math.floor(rng() * 6);
    const from = s.pos[seat];
    const step = moveFrom(from, die);
    const pos: [number, number] = [...s.pos];
    pos[seat] = step.to;
    return {
      pos,
      next: seat === 0 ? 1 : 0,
      last: { seat, die, from, ...step },
      rolls: s.rolls + 1,
    };
  },

  outcome(s) {
    const winner = s.pos.indexOf(SL_LAST);
    return winner === -1 ? null : { winner: winner as Seat, draw: false };
  },
};
