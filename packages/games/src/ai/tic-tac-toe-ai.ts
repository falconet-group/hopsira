// Computer opponent for Tic-Tac-Toe. Pure, so it is tested here; it runs on the phone.
// Zor plays perfectly (it looks at every possible game, so it never loses).
// Orta wins or blocks when it sees one move ahead, otherwise plays a sensible cell, and
// sometimes slips, so a fork can beat it. Kolay mostly plays anywhere and takes a win only
// half the time it has one.
import { TTT_LINES } from '../rules/tic-tac-toe.ts';
import type { Rng, Seat } from '../rules/types.ts';
import type { AiLevel } from './four-in-a-row-ai.ts';

type Cells = (Seat | null)[];

/** Chance that Kolay takes a win it has. */
const EASY_TAKES_WIN = 0.5;
/** Chance that Orta plays a random cell when nothing is urgent. */
const MEDIUM_SLIP = 0.25;
const CORNERS = [0, 2, 6, 8];

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);
const openCells = (cells: Cells) => cells.flatMap((c, i) => (c === null ? [i] : []));

function winnerOf(cells: Cells): Seat | null {
  for (const [a, b, c] of TTT_LINES) {
    const v = cells[a];
    if (v !== null && v !== undefined && v === cells[b] && v === cells[c]) return v;
  }
  return null;
}

/** Cells where `seat` completes a line at once. */
function winningCells(cells: Cells, seat: Seat): number[] {
  return openCells(cells).filter((i) => {
    const next = cells.slice();
    next[i] = seat;
    return winnerOf(next) === seat;
  });
}

/** The value of a position for `me` with `toMove` to play: +, 0 or −, sooner wins worth more. */
function value(cells: Cells, toMove: Seat, me: Seat, memo: Map<string, number>): number {
  const key = cells.map((c) => (c === null ? '.' : c)).join('') + toMove;
  const known = memo.get(key);
  if (known !== undefined) return known;
  const w = winnerOf(cells);
  const open = openCells(cells);
  let out: number;
  if (w !== null) out = (w === me ? 1 : -1) * (open.length + 1);
  else if (open.length === 0) out = 0;
  else {
    const scores = open.map((i) => {
      const next = cells.slice();
      next[i] = toMove;
      return value(next, other(toMove), me, memo);
    });
    out = toMove === me ? Math.max(...scores) : Math.min(...scores);
  }
  memo.set(key, out);
  return out;
}

/** The cell the computer plays as `me` on this board. The board must have a free cell. */
export function chooseCell(cells: Cells, me: Seat, level: AiLevel, rng: Rng): number {
  const open = openCells(cells);
  if (open.length === 0) throw new Error('board is full');
  const pick = (xs: number[]) => xs[Math.floor(rng() * xs.length)]!;

  if (level === 'hard') {
    // With perfect play every first move draws, so on an empty board any cell is as good;
    // this also spares a slow phone the one big search (about 20 ms, 70 ms on a slow phone).
    if (open.length === 9) return pick(open);
    const memo = new Map<string, number>();
    const scored = open.map((i) => {
      const next = cells.slice();
      next[i] = me;
      return { i, v: value(next, other(me), me, memo) };
    });
    const best = Math.max(...scored.map((s) => s.v));
    // Among equally good cells pick any, so the games do not all look the same.
    return pick(scored.filter((s) => s.v === best).map((s) => s.i));
  }

  const wins = winningCells(cells, me);
  if (level === 'easy') return wins.length > 0 && rng() < EASY_TAKES_WIN ? pick(wins) : pick(open);

  if (wins.length > 0) return pick(wins);
  const blocks = winningCells(cells, other(me));
  if (blocks.length > 0) return pick(blocks);
  if (rng() < MEDIUM_SLIP) return pick(open);
  if (cells[4] === null) return 4;
  const corners = CORNERS.filter((i) => cells[i] === null);
  return pick(corners.length > 0 ? corners : open);
}
