import { describe, expect, it } from 'vitest';
import {
  C4_COLS,
  chooseColumn,
  fourInARow as c4,
  landingRow,
  seededRng,
  type AiLevel,
  type FourInARowState,
  type Seat,
} from '../src/index.ts';

const rng = seededRng(1);
const at = (r: number, c: number) => r * C4_COLS + c;

function play(first: Seat, cols: number[]): FourInARowState {
  let s = c4.initial(first, rng);
  for (const col of cols) {
    const seat = c4.turn(s);
    expect(c4.validate(s, { col }, seat), `col ${col}`).toBeNull();
    s = c4.apply(s, { col }, seat, rng);
  }
  return s;
}

describe('four-in-a-row rules', () => {
  it('drops a disc to the lowest free cell of the column', () => {
    const s = play(0, [3, 3]);
    expect(s.cells[at(5, 3)]).toBe(0);
    expect(s.cells[at(4, 3)]).toBe(1);
    expect(s.last).toBe(at(4, 3));
    expect(landingRow(s.cells, 3)).toBe(3);
  });

  it('wins across, down and on both diagonals', () => {
    // Across on the bottom row: seat 0 plays 0..3, seat 1 stacks on top.
    expect(play(0, [0, 0, 1, 1, 2, 2, 3]).line).toEqual([at(5, 0), at(5, 1), at(5, 2), at(5, 3)]);
    // Down in column 6.
    expect(play(0, [6, 0, 6, 0, 6, 0, 6]).line).toEqual([at(2, 6), at(3, 6), at(4, 6), at(5, 6)]);
    // Diagonal ↗ from (5,0) to (2,3).
    const up = play(0, [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]);
    expect(up.line).toEqual([at(2, 3), at(3, 2), at(4, 1), at(5, 0)]);
    expect(c4.outcome(up)).toEqual({ winner: 0, draw: false });
    // Diagonal ↖ from (5,6) to (2,3).
    const down = play(0, [6, 5, 5, 4, 4, 3, 4, 3, 3, 0, 3]);
    expect(down.line).toEqual([at(2, 3), at(3, 4), at(4, 5), at(5, 6)]);
  });

  it('marks exactly four cells, including the new disc, when a line is longer', () => {
    // Seat 0 builds 0,1,2 _ 4,5 on the bottom row, then fills 3: six in a row.
    const s = play(0, [0, 0, 1, 1, 2, 2, 4, 4, 5, 5, 3]);
    expect(s.line).toHaveLength(4);
    expect(s.line).toContain(at(5, 3));
  });

  it('detects a draw on a full board with no line', () => {
    // Columns filled in a pattern that never lines up four: pairs of columns per row band.
    const cols = [0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 2, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 2, 4, 5, 4, 5, 4, 5, 5, 4, 5, 4, 5, 4, 6, 6, 6, 6, 6, 6];
    const s = play(0, cols);
    expect(c4.outcome(s)).toEqual({ winner: null, draw: true });
  });

  it('refuses moves out of turn, into a full column and after the end', () => {
    let s = c4.initial(1, rng);
    expect(c4.validate(s, { col: 0 }, 0)).toBe('not_your_turn');
    s = play(0, [0, 0, 0, 0, 0, 0]);
    expect(c4.validate(s, { col: 0 }, c4.turn(s))).toBe('column_full');
    const won = play(0, [0, 1, 0, 1, 0, 1, 0]);
    expect(c4.validate(won, { col: 2 }, 1)).toBe('game_over');
  });

  it('accepts only a column number 0 to 6 as a move', () => {
    const parse = (v: unknown) => c4.moveSchema.safeParse(v).success;
    expect(parse({ col: 0 })).toBe(true);
    expect(parse({ col: 6 })).toBe(true);
    expect(parse({ col: 7 })).toBe(false);
    expect(parse({ col: 2.5 })).toBe(false);
    expect(parse({ col: 1, row: 0 })).toBe(false);
  });

  it('random legal games always end in a consistent state', () => {
    for (let seed = 0; seed < 300; seed++) {
      const r = seededRng(seed);
      let s = c4.initial(seed % 2 === 0 ? 0 : 1, r);
      let moves = 0;
      while (!c4.outcome(s)) {
        const free = [0, 1, 2, 3, 4, 5, 6].filter((c) => landingRow(s.cells, c) >= 0);
        s = c4.apply(s, { col: free[Math.floor(r() * free.length)]! }, c4.turn(s), r);
        moves++;
      }
      // Discs sit on the floor or on another disc: no gaps under any disc.
      for (let i = 0; i < 35; i++) if (s.cells[i] !== null) expect(s.cells[i + C4_COLS]).not.toBeNull();
      const out = c4.outcome(s)!;
      const counts = [0, 1].map((p) => s.cells.filter((x) => x === p).length);
      expect(Math.abs(counts[0]! - counts[1]!)).toBeLessThanOrEqual(1);
      if (out.draw) expect(moves).toBe(42);
      else expect(s.line!.every((i) => s.cells[i] === out.winner)).toBe(true);
    }
  });
});

describe('four-in-a-row computer', () => {
  const levels: AiLevel[] = ['medium', 'hard'];

  it('takes a win when it has one', () => {
    // Seat 1 has three on the bottom row (columns 1, 2, 3); column 0 is seat 0's, so only 4 wins.
    const s = play(0, [0, 1, 0, 2, 6, 3, 6]);
    for (const level of levels) {
      const col = chooseColumn(s.cells, 1, level, seededRng(5));
      expect(col).toBe(4); // the only empty cell next to the three
      const after = c4.apply(s, { col }, 1, rng);
      expect(c4.outcome(after)?.winner).toBe(1);
    }
  });

  it('blocks the other player’s immediate win', () => {
    // Seat 0 has three stacked in column 2; seat 1 to move must block on top.
    const s = play(0, [2, 5, 2, 6, 2]);
    for (const level of levels) expect(chooseColumn(s.cells, 1, level, seededRng(9))).toBe(2);
  });

  it('always plays a legal column, at every level, until the board is full', () => {
    for (const level of ['easy', 'medium', 'hard'] as AiLevel[]) {
      const r = seededRng(level.length);
      let s = c4.initial(0, r);
      while (!c4.outcome(s)) {
        const seat = c4.turn(s);
        const col = chooseColumn(s.cells, seat, level, r);
        expect(c4.validate(s, { col }, seat)).toBeNull();
        s = c4.apply(s, { col }, seat, r);
      }
    }
  });

  it('hard beats a random player nearly always', () => {
    let wins = 0;
    for (let seed = 0; seed < 20; seed++) {
      const r = seededRng(100 + seed);
      const ai: Seat = seed % 2 === 0 ? 0 : 1;
      let s = c4.initial(0, r);
      while (!c4.outcome(s)) {
        const seat = c4.turn(s);
        const free = [0, 1, 2, 3, 4, 5, 6].filter((c) => landingRow(s.cells, c) >= 0);
        const col = seat === ai ? chooseColumn(s.cells, ai, 'hard', r) : free[Math.floor(r() * free.length)]!;
        s = c4.apply(s, { col }, seat, r);
      }
      if (c4.outcome(s)!.winner === ai) wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(19);
  });

  it('thinks fast enough for a phone on the hardest level', () => {
    const s = play(0, [3, 3, 2, 4]);
    const t0 = performance.now();
    chooseColumn(s.cells, 0, 'hard', seededRng(1));
    expect(performance.now() - t0).toBeLessThan(1500);
  });
});
