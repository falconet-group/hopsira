// Computer opponent for Four in a Row: minimax with alpha-beta pruning over a plain board.
// Levels (spec 11 §4.0): Kolay looks 2 moves ahead and sometimes plays a random column,
// Orta looks 4 ahead, Zor 6. Runs in a Web Worker on the phone; pure, so it is tested here.
import { C4_COLS, C4_ROWS, landingRow, lineThrough } from '../rules/four-in-a-row.ts';
import type { Rng, Seat } from '../rules/types.ts';

export type AiLevel = 'easy' | 'medium' | 'hard';

export const AI_DEPTH: Record<AiLevel, number> = { easy: 2, medium: 4, hard: 6 };
/** Chance that Kolay ignores its search and drops a random legal disc. */
const EASY_RANDOM = 0.3;
/** Columns tried centre first: better moves first means more pruning. */
const ORDER = [3, 2, 4, 1, 5, 0, 6];
const WIN = 1_000_000;

type Cells = (Seat | null)[];

/** Every run of four cells on the board, once. */
const WINDOWS: number[][] = (() => {
  const out: number[][] = [];
  for (let r = 0; r < C4_ROWS; r++)
    for (let c = 0; c < C4_COLS; c++)
      for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]] as const) {
        const w = [0, 1, 2, 3].map((k) => [r + dr * k, c + dc * k] as const);
        if (w.every(([rr, cc]) => rr >= 0 && rr < C4_ROWS && cc >= 0 && cc < C4_COLS)) out.push(w.map(([rr, cc]) => rr * C4_COLS + cc));
      }
  return out;
})();

/** How good the board looks for `me`: open threes and twos, and the centre column. */
function score(cells: Cells, me: Seat): number {
  const them: Seat = me === 0 ? 1 : 0;
  let s = 0;
  for (let r = 0; r < C4_ROWS; r++) {
    const v = cells[r * C4_COLS + 3];
    if (v === me) s += 3;
    else if (v === them) s -= 3;
  }
  for (const w of WINDOWS) {
    let mine = 0;
    let theirs = 0;
    for (const i of w) {
      if (cells[i] === me) mine++;
      else if (cells[i] === them) theirs++;
    }
    if (theirs === 0) s += mine === 3 ? 5 : mine === 2 ? 2 : 0;
    else if (mine === 0) s -= theirs === 3 ? 4 : 0;
  }
  return s;
}

function search(cells: Cells, depth: number, alpha: number, beta: number, toMove: Seat, me: Seat, ply: number): number {
  let any = false;
  if (depth === 0) return score(cells, me);
  let best = toMove === me ? -Infinity : Infinity;
  for (const col of ORDER) {
    const row = landingRow(cells, col);
    if (row < 0) continue;
    any = true;
    const at = row * C4_COLS + col;
    cells[at] = toMove;
    let v: number;
    // A win found sooner scores higher, so the computer takes it at once and delays a loss.
    if (lineThrough(cells, at)) v = toMove === me ? WIN - ply : -WIN + ply;
    else v = search(cells, depth - 1, alpha, beta, toMove === 0 ? 1 : 0, me, ply + 1);
    cells[at] = null;
    if (toMove === me) {
      best = Math.max(best, v);
      alpha = Math.max(alpha, v);
    } else {
      best = Math.min(best, v);
      beta = Math.min(beta, v);
    }
    if (alpha >= beta) break;
  }
  return any ? best : 0; // full board: a draw
}

/** The column the computer plays for `me` on this board. Always a legal column. */
export function chooseColumn(cells: readonly (Seat | null)[], me: Seat, level: AiLevel, rng: Rng): number {
  const board = cells.slice();
  const legal = ORDER.filter((c) => landingRow(board, c) >= 0);
  if (legal.length === 0) throw new Error('board is full');
  if (level === 'easy' && rng() < EASY_RANDOM) return legal[Math.floor(rng() * legal.length)]!;
  const them: Seat = me === 0 ? 1 : 0;
  let best = -Infinity;
  let picks: number[] = [];
  for (const col of legal) {
    const at = landingRow(board, col) * C4_COLS + col;
    board[at] = me;
    const v = lineThrough(board, at) ? WIN : search(board, AI_DEPTH[level] - 1, -Infinity, Infinity, them, me, 1);
    board[at] = null;
    if (v > best) {
      best = v;
      picks = [col];
    } else if (v === best) picks.push(col);
  }
  // Equal moves: pick one at random so games do not repeat.
  return picks[Math.floor(rng() * picks.length)]!;
}
