// Tic-Tac-Toe (XOX). Seat 0 plays X, seat 1 plays O; who moves first alternates per round.
import { z } from 'zod';
import type { Outcome, Seat, TurnRules } from './types.ts';

export interface TicTacToeState {
  /** Nine cells, row by row from the top left. */
  cells: (Seat | null)[];
  next: Seat;
  /** The three winning cells, once someone has won. */
  line: number[] | null;
}

export interface TicTacToeMove {
  cell: number;
}

export const TTT_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function findLine(cells: (Seat | null)[]): number[] | null {
  for (const [a, b, c] of TTT_LINES) {
    const v = cells[a];
    if (v !== null && v !== undefined && v === cells[b] && v === cells[c]) return [a, b, c];
  }
  return null;
}

export const ticTacToe: TurnRules<TicTacToeState, TicTacToeMove> = {
  key: 'tic-tac-toe',
  moveSchema: z.object({ cell: z.number().int().min(0).max(8) }).strict(),
  turnSeconds: 30,

  initial: (first) => ({ cells: Array<Seat | null>(9).fill(null), next: first, line: null }),

  turn: (s) => s.next,

  validate(s, move, seat) {
    if (ticTacToe.outcome(s)) return 'game_over';
    if (seat !== s.next) return 'not_your_turn';
    if (s.cells[move.cell] !== null) return 'cell_taken';
    return null;
  },

  apply(s, move, seat) {
    const cells = s.cells.slice();
    cells[move.cell] = seat;
    return { cells, next: seat === 0 ? 1 : 0, line: findLine(cells) };
  },

  outcome(s): Outcome | null {
    if (s.line) return { winner: s.cells[s.line[0]!] ?? null, draw: false };
    if (s.cells.every((c) => c !== null)) return { winner: null, draw: true };
    return null;
  },
};
