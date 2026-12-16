// Four in a Row: 7 columns × 6 rows. Players drop a disc into a column; it falls to the lowest
// free cell. Four in a line across, down or diagonally wins; a full board is a draw.
// Seat 0 plays the orange disc, seat 1 the white one; who drops first alternates per round.
import { z } from 'zod';
import type { Outcome, Seat, TurnRules } from './types.ts';

export const C4_COLS = 7;
export const C4_ROWS = 6;

export interface FourInARowState {
  /** 42 cells, row by row from the top left: index = row * 7 + col, row 0 at the top. */
  cells: (Seat | null)[];
  next: Seat;
  /** The four winning cells, once someone has won. */
  line: number[] | null;
  /** The cell the latest disc landed in. */
  last: number | null;
}

export interface FourInARowMove {
  col: number;
}

/** Row the next disc in `col` lands in, or -1 when the column is full. */
export function landingRow(cells: readonly (Seat | null)[], col: number): number {
  for (let r = C4_ROWS - 1; r >= 0; r--) if (cells[r * C4_COLS + col] === null) return r;
  return -1;
}

const DIRS: readonly [number, number][] = [
  [0, 1], // across
  [1, 0], // down
  [1, 1], // diagonal ↘
  [1, -1], // diagonal ↙
];

/** The four cells through `at` that belong to the same player, if there are four in a line. */
export function lineThrough(cells: readonly (Seat | null)[], at: number): number[] | null {
  const who = cells[at];
  if (who === null || who === undefined) return null;
  const r0 = Math.floor(at / C4_COLS);
  const c0 = at % C4_COLS;
  for (const [dr, dc] of DIRS) {
    const run = [at];
    for (const sign of [1, -1]) {
      let r = r0 + dr * sign;
      let c = c0 + dc * sign;
      while (r >= 0 && r < C4_ROWS && c >= 0 && c < C4_COLS && cells[r * C4_COLS + c] === who) {
        run.push(r * C4_COLS + c);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (run.length >= 4) {
      // Keep the four nearest the new disc, in board order, so the drawn line is exactly four.
      run.sort((a, b) => a - b);
      const i = Math.max(0, Math.min(run.indexOf(at) - 1, run.length - 4));
      return run.slice(i, i + 4);
    }
  }
  return null;
}

export const fourInARow: TurnRules<FourInARowState, FourInARowMove> = {
  key: 'four-in-a-row',
  moveSchema: z.object({ col: z.number().int().min(0).max(C4_COLS - 1) }).strict(),
  turnSeconds: 30,

  initial: (first) => ({ cells: Array<Seat | null>(C4_COLS * C4_ROWS).fill(null), next: first, line: null, last: null }),

  turn: (s) => s.next,

  validate(s, move, seat) {
    if (fourInARow.outcome(s)) return 'game_over';
    if (seat !== s.next) return 'not_your_turn';
    if (landingRow(s.cells, move.col) < 0) return 'column_full';
    return null;
  },

  apply(s, move, seat) {
    const cells = s.cells.slice();
    const at = landingRow(cells, move.col) * C4_COLS + move.col;
    cells[at] = seat;
    return { cells, next: seat === 0 ? 1 : 0, line: lineThrough(cells, at), last: at };
  },

  outcome(s): Outcome | null {
    if (s.line) return { winner: s.cells[s.line[0]!] ?? null, draw: false };
    if (s.cells.every((c) => c !== null)) return { winner: null, draw: true };
    return null;
  },
};
