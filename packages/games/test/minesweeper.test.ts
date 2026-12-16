import { describe, expect, it } from 'vitest';
import {
  MINES_LEVELS,
  minesCount,
  minesFlag,
  minesLeft,
  minesNeighbours,
  minesNew,
  minesReveal,
  parseMines,
  seededRng,
  type MinesLevel,
  type MinesState,
} from '../src/index.ts';

const LEVELS = Object.keys(MINES_LEVELS) as MinesLevel[];
const never = () => {
  throw new Error('the mines are already laid');
};

/** An easy board (8 × 8) with mines on the given cells, nothing opened. */
function board(mines: number[]): MinesState {
  const s = minesNew('easy');
  return { ...s, mines: s.mines.map((_, k) => mines.includes(k)) };
}
const opened = (s: MinesState) => s.open.filter(Boolean).length;

describe('Minesweeper', () => {
  it('starts with a closed board of the right size and no mines yet', () => {
    for (const l of LEVELS) {
      const s = minesNew(l);
      const { cols, rows, mines } = MINES_LEVELS[l];
      expect(s.open).toHaveLength(cols * rows);
      expect(cols).toBeLessThanOrEqual(9);
      expect(s.mines.some(Boolean) || s.open.some(Boolean) || s.flags.some(Boolean)).toBe(false);
      expect(minesLeft(s)).toBe(mines);
    }
    expect(minesNeighbours('easy', 0).sort((a, b) => a - b)).toEqual([1, 8, 9]);
    expect(minesNeighbours('easy', 9)).toHaveLength(8);
    expect(minesNeighbours('easy', 63).sort((a, b) => a - b)).toEqual([54, 55, 62]);
  });

  it('the first tap is always safe, its neighbours too, and the right number of mines is laid', () => {
    for (const l of LEVELS) {
      const n = MINES_LEVELS[l].cols * MINES_LEVELS[l].rows;
      for (let seed = 1; seed <= 120; seed++) {
        const first = seed % n;
        const r = minesReveal(minesNew(l), first, seededRng(seed));
        expect(r.boom).toBe(false);
        expect(r.state.mines.filter(Boolean)).toHaveLength(MINES_LEVELS[l].mines);
        for (const k of [first, ...minesNeighbours(l, first)]) expect(r.state.mines[k]).toBe(false);
        // No mines around it, so it opens an area, not a lone cell.
        expect(r.opened).toBeGreaterThan(1);
      }
    }
  });

  it('numbers count the mines around a cell, diagonals included', () => {
    const s = board([0, 2, 16, 18]);
    expect(minesCount(s, 9)).toBe(4);
    expect(minesCount(s, 1)).toBe(2);
    expect(minesCount(s, 63)).toBe(0);
  });

  it('opening an empty cell opens the area around it up to the numbers, but not flagged cells', () => {
    // A wall of mines down column 3: cells left of it are numbers or empty.
    const wall = [3, 11, 19, 27, 35, 43, 51, 59];
    let s = minesFlag(board(wall), 16);
    const r = minesReveal(s, 0, never);
    expect(r.boom).toBe(false);
    s = r.state;
    // Columns 0–2 open (column 2 shows numbers), except the flagged cell; nothing right of the wall.
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const k = row * 8 + col;
        expect(s.open[k], `cell ${k}`).toBe(col < 3 && k !== 16);
      }
    }
    expect(minesCount(s, 2)).toBe(2);
  });

  it('a mine ends the game; nothing moves after that', () => {
    const r = minesReveal(board([20, 21]), 21, never);
    expect(r.boom).toBe(true);
    expect(r.state.over).toBe('lost');
    expect(r.state.hit).toBe(21);
    expect(minesReveal(r.state, 0, never).opened).toBe(0);
    expect(minesFlag(r.state, 0)).toBe(r.state);
  });

  it('flags go on closed cells only, guard the cell, and count down the mines left', () => {
    let s = board([20, 21, 30, 40, 50, 1, 2, 3, 4, 5]);
    s = minesFlag(s, 20);
    expect(s.flags[20]).toBe(true);
    expect(minesLeft(s)).toBe(9);
    expect(minesReveal(s, 20, never).opened).toBe(0); // a flagged mine does not go off
    s = minesFlag(s, 20);
    expect(s.flags[20]).toBe(false);
    s = minesReveal(s, 63, never).state;
    expect(s.open[63]).toBe(true);
    expect(minesFlag(s, 63)).toBe(s); // an opened cell takes no flag
    expect(minesFlag(s, -1)).toBe(s);
  });

  it('tapping a number whose flags match opens the rest around it; a wrong flag goes off', () => {
    const s = board([0, 63, 62, 61, 60, 59, 58, 57, 56, 55]);
    let t = minesReveal(s, 9, never).state; // shows 1
    expect(minesCount(t, 9)).toBe(1);
    expect(minesReveal(t, 9, never).opened).toBe(0); // no flag yet: nothing happens
    t = minesFlag(t, 0);
    const r = minesReveal(t, 9, never);
    expect(r.boom).toBe(false);
    for (const k of [1, 2, 8, 10, 16, 17, 18]) expect(r.state.open[k]).toBe(true);
    const wrong = minesFlag(minesReveal(s, 9, never).state, 1);
    const w = minesReveal(wrong, 9, never);
    expect(w.boom).toBe(true);
    expect(w.state.hit).toBe(0);
  });

  it('opening every safe cell wins and flags every mine', () => {
    const mines = [0, 7, 56, 63, 27, 28, 35, 36, 10, 53];
    let s = board(mines);
    for (let k = 0; k < 64; k++) if (!mines.includes(k) && !s.open[k]) s = minesReveal(s, k, never).state;
    expect(s.over).toBe('won');
    expect(s.flags).toEqual(s.mines);
    expect(minesLeft(s)).toBe(0);
  });

  it('200 random players who only open safe cells always win, on every level', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const level = LEVELS[seed % 3]!;
      const rng = seededRng(seed);
      let s = minesNew(level);
      s = minesReveal(s, Math.floor(rng() * s.open.length), rng).state;
      for (let guard = 0; !s.over && guard < 500; guard++) {
        const safe = s.mines.flatMap((m, k) => (m || s.open[k] ? [] : [k]));
        s = minesReveal(s, safe[Math.floor(rng() * safe.length)]!, rng).state;
      }
      expect(s.over).toBe('won');
      expect(opened(s)).toBe(s.open.length - MINES_LEVELS[level].mines);
    }
  });

  it('reads a saved game back and refuses broken or finished ones', () => {
    const s = minesFlag(minesReveal(minesNew('medium'), 50, seededRng(7)).state, 0);
    const back = parseMines(JSON.parse(JSON.stringify(s)));
    expect(back).toEqual(s);
    expect(parseMines(minesNew('hard'))).toEqual(minesNew('hard'));
    expect(parseMines(null)).toBeNull();
    expect(parseMines({ ...s, level: 'huge' })).toBeNull();
    expect(parseMines({ ...s, open: s.open.slice(1) })).toBeNull();
    expect(parseMines({ ...s, mines: s.mines.map(() => false) })).toBeNull(); // opened cells but no mines
    const mine = s.mines.indexOf(true);
    expect(parseMines({ ...s, open: s.open.map((o, k) => o || k === mine) })).toBeNull(); // a mine shown open
    expect(parseMines({ ...s, mines: s.mines.map((m, k) => m || k === s.mines.indexOf(false)) })).toBeNull();
    let won = board([0, 7, 56, 63, 27, 28, 35, 36, 10, 53]);
    won = { ...won, open: won.mines.map((m) => !m) };
    expect(parseMines(won)).toBeNull();
  });
});
