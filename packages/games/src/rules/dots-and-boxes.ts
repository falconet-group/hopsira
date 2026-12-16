// Dots and Boxes (Kutu Kapmaca) on a 4 × 4 box board (5 × 5 dots, 40 lines). Players take
// turns drawing one line between two neighbouring dots. Closing the fourth side of a box wins
// that box and the same player moves again. When every box is taken, more boxes wins; 8–8 is a draw.
import { z } from 'zod';
import type { Outcome, Seat, TurnRules } from './types.ts';

export const DB_ROWS = 4;
export const DB_COLS = 4;

export type LineKind = 'h' | 'v';

export interface DotsAndBoxesMove {
  /** h: a horizontal line, index row * cols + col, rows 0..rows (top edge of box row `row`).
   *  v: a vertical line, index row * (cols + 1) + col, cols 0..cols (left edge of box column `col`). */
  kind: LineKind;
  index: number;
}

export interface DotsAndBoxesState {
  rows: number;
  cols: number;
  /** Who drew each horizontal line, (rows + 1) × cols. */
  h: (Seat | null)[];
  /** Who drew each vertical line, rows × (cols + 1). */
  v: (Seat | null)[];
  /** Who closed each box, rows × cols, row by row. */
  boxes: (Seat | null)[];
  next: Seat;
  /** The latest line, so both phones can mark it. */
  last: DotsAndBoxesMove | null;
}

export const lineCount = (s: Pick<DotsAndBoxesState, 'rows' | 'cols'>, kind: LineKind) =>
  kind === 'h' ? (s.rows + 1) * s.cols : s.rows * (s.cols + 1);

/** Is box (row, col) closed on all four sides? */
function closed(s: DotsAndBoxesState, h: (Seat | null)[], v: (Seat | null)[], r: number, c: number) {
  const w = s.cols;
  return h[r * w + c] != null && h[(r + 1) * w + c] != null && v[r * (w + 1) + c] != null && v[r * (w + 1) + c + 1] != null;
}

/** The boxes (as [row, col]) on either side of a line. */
export function boxesBeside(s: Pick<DotsAndBoxesState, 'rows' | 'cols'>, m: DotsAndBoxesMove): [number, number][] {
  const out: [number, number][] = [];
  if (m.kind === 'h') {
    const r = Math.floor(m.index / s.cols);
    const c = m.index % s.cols;
    if (r > 0) out.push([r - 1, c]);
    if (r < s.rows) out.push([r, c]);
  } else {
    const r = Math.floor(m.index / (s.cols + 1));
    const c = m.index % (s.cols + 1);
    if (c > 0) out.push([r, c - 1]);
    if (c < s.cols) out.push([r, c]);
  }
  return out;
}

export const boxCount = (s: DotsAndBoxesState, seat: Seat) => s.boxes.filter((b) => b === seat).length;

export const dotsAndBoxes: TurnRules<DotsAndBoxesState, DotsAndBoxesMove> = {
  key: 'dots-and-boxes',
  moveSchema: z
    .object({ kind: z.enum(['h', 'v']), index: z.number().int().min(0).max(99) })
    .strict(),
  turnSeconds: 20,

  initial: (first) => ({
    rows: DB_ROWS,
    cols: DB_COLS,
    h: Array<Seat | null>((DB_ROWS + 1) * DB_COLS).fill(null),
    v: Array<Seat | null>(DB_ROWS * (DB_COLS + 1)).fill(null),
    boxes: Array<Seat | null>(DB_ROWS * DB_COLS).fill(null),
    next: first,
    last: null,
  }),

  turn: (s) => s.next,

  validate(s, move, seat) {
    if (dotsAndBoxes.outcome(s)) return 'game_over';
    if (seat !== s.next) return 'not_your_turn';
    if (move.index >= lineCount(s, move.kind)) return 'no_such_line';
    if (s[move.kind][move.index] !== null) return 'line_taken';
    return null;
  },

  apply(s, move, seat) {
    const h = s.h.slice();
    const v = s.v.slice();
    (move.kind === 'h' ? h : v)[move.index] = seat;
    const boxes = s.boxes.slice();
    let scored = false;
    for (const [r, c] of boxesBeside(s, move)) {
      const i = r * s.cols + c;
      if (boxes[i] === null && closed(s, h, v, r, c)) {
        boxes[i] = seat;
        scored = true;
      }
    }
    const other: Seat = seat === 0 ? 1 : 0;
    return { ...s, h, v, boxes, next: scored ? seat : other, last: { kind: move.kind, index: move.index } };
  },

  outcome(s): Outcome | null {
    if (s.boxes.some((b) => b === null)) return null;
    const a = boxCount(s, 0);
    const b = boxCount(s, 1);
    if (a === b) return { winner: null, draw: true };
    return { winner: a > b ? 0 : 1, draw: false };
  },
};
