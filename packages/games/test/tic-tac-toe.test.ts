import { describe, expect, it } from 'vitest';
import { seededRng, ticTacToe, TTT_LINES, type Seat, type TicTacToeState } from '../src/index.ts';

const rng = seededRng(1);

function play(first: Seat, cells: number[]): TicTacToeState {
  let s = ticTacToe.initial(first, rng);
  for (const cell of cells) {
    const seat = ticTacToe.turn(s);
    expect(ticTacToe.validate(s, { cell }, seat)).toBeNull();
    s = ticTacToe.apply(s, { cell }, seat, rng);
  }
  return s;
}

describe('tic-tac-toe rules', () => {
  it('detects every row, column and diagonal', () => {
    for (const line of TTT_LINES) {
      // Seat 0 takes the line; seat 1 plays the first free cells that are not on it.
      const others = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => !line.includes(c));
      const s = play(0, [line[0], others[0]!, line[1], others[1]!, line[2]]);
      expect(ticTacToe.outcome(s)).toEqual({ winner: 0, draw: false });
      expect(s.line).toEqual([...line]);
    }
  });

  it('detects a draw on a full board with no line', () => {
    // X O X / X O O / O X X
    const s = play(0, [0, 1, 2, 4, 3, 5, 7, 6, 8]);
    expect(ticTacToe.outcome(s)).toEqual({ winner: null, draw: true });
  });

  it('refuses moves out of turn, on taken cells and after the end', () => {
    let s = ticTacToe.initial(1, rng);
    expect(ticTacToe.validate(s, { cell: 4 }, 0)).toBe('not_your_turn');
    s = ticTacToe.apply(s, { cell: 4 }, 1, rng);
    expect(ticTacToe.validate(s, { cell: 4 }, 0)).toBe('cell_taken');
    const won = play(0, [0, 3, 1, 4, 2]);
    expect(ticTacToe.validate(won, { cell: 8 }, 1)).toBe('game_over');
  });

  it('accepts only a cell number 0 to 8 as a move', () => {
    const parse = (v: unknown) => ticTacToe.moveSchema.safeParse(v).success;
    expect(parse({ cell: 0 })).toBe(true);
    expect(parse({ cell: 9 })).toBe(false);
    expect(parse({ cell: 1.5 })).toBe(false);
    expect(parse({ cell: '1' })).toBe(false);
    expect(parse({ cell: 1, winner: 0 })).toBe(false);
  });

  it('random legal games always end in a consistent state', () => {
    for (let seed = 0; seed < 300; seed++) {
      const r = seededRng(seed);
      let s = ticTacToe.initial(seed % 2 === 0 ? 0 : 1, r);
      let moves = 0;
      while (!ticTacToe.outcome(s)) {
        const free = s.cells.flatMap((c, i) => (c === null ? [i] : []));
        const cell = free[Math.floor(r() * free.length)]!;
        s = ticTacToe.apply(s, { cell }, ticTacToe.turn(s), r);
        moves++;
      }
      const out = ticTacToe.outcome(s)!;
      const x = s.cells.filter((c) => c === 0).length;
      const o = s.cells.filter((c) => c === 1).length;
      expect(Math.abs(x - o)).toBeLessThanOrEqual(1);
      expect(x + o).toBe(moves);
      if (out.draw) expect(moves).toBe(9);
      else expect(s.line && s.line.every((c) => s.cells[c] === out.winner)).toBe(true);
    }
  });
});
