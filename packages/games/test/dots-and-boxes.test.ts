import { describe, expect, it } from 'vitest';
import {
  boxCount,
  boxesBeside,
  dotsAndBoxes as db,
  lineCount,
  seededRng,
  type DotsAndBoxesMove,
  type DotsAndBoxesState,
  type Seat,
} from '../src/index.ts';

const rng = seededRng(1);
const H = (index: number): DotsAndBoxesMove => ({ kind: 'h', index });
const V = (index: number): DotsAndBoxesMove => ({ kind: 'v', index });

/** Plays the moves in turn order, checking each is legal. */
function play(first: Seat, moves: DotsAndBoxesMove[]): DotsAndBoxesState {
  let s = db.initial(first, rng);
  for (const m of moves) {
    const seat = db.turn(s);
    expect(db.validate(s, m, seat), JSON.stringify(m)).toBeNull();
    s = db.apply(s, m, seat, rng);
  }
  return s;
}

const freeLines = (s: DotsAndBoxesState): DotsAndBoxesMove[] => [
  ...s.h.flatMap((x, i) => (x === null ? [H(i)] : [])),
  ...s.v.flatMap((x, i) => (x === null ? [V(i)] : [])),
];

describe('dots-and-boxes rules', () => {
  it('starts with a 4 × 4 board: 40 empty lines, 16 empty boxes', () => {
    const s = db.initial(1, rng);
    expect([s.h.length, s.v.length, s.boxes.length]).toEqual([20, 20, 16]);
    expect(lineCount(s, 'h') + lineCount(s, 'v')).toBe(40);
    expect(db.turn(s)).toBe(1);
    expect(db.outcome(s)).toBeNull();
  });

  it('finds the boxes on each side of a line', () => {
    const s = db.initial(0, rng);
    expect(boxesBeside(s, H(0))).toEqual([[0, 0]]); // top edge
    expect(boxesBeside(s, H(5))).toEqual([[0, 1], [1, 1]]);
    expect(boxesBeside(s, H(19))).toEqual([[3, 3]]); // bottom edge
    expect(boxesBeside(s, V(0))).toEqual([[0, 0]]); // left edge
    expect(boxesBeside(s, V(6))).toEqual([[1, 0], [1, 1]]); // row 1, between columns 0 and 1
    expect(boxesBeside(s, V(4))).toEqual([[0, 3]]); // right edge
  });

  it('passes the turn after a line that closes nothing', () => {
    const s = play(0, [H(0)]);
    expect(db.turn(s)).toBe(1);
    expect(s.h[0]).toBe(0);
    expect(s.last).toEqual(H(0));
  });

  it('gives the box to whoever draws its fourth side, who then moves again', () => {
    // Top-left box: top H0, bottom H4, left V0, right V1. Seat 0 draws H0, seat 1 H4, seat 0 V0, seat 1 V1.
    const s = play(0, [H(0), H(4), V(0), V(1)]);
    expect(s.boxes[0]).toBe(1);
    expect(boxCount(s, 1)).toBe(1);
    expect(db.turn(s)).toBe(1);
  });

  it('closes two boxes with one line and still moves only once more', () => {
    // Boxes (0,0) and (0,1) share V1. Draw everything else around them first.
    const s = play(0, [H(0), H(1), H(4), H(5), V(0), V(2), V(1)]);
    // 7 moves, nothing closed until V1: seats alternate 0,1,0,1,0,1,0 → seat 0 draws V1.
    expect(s.boxes.slice(0, 2)).toEqual([0, 0]);
    expect(boxCount(s, 0)).toBe(2);
    expect(db.turn(s)).toBe(0);
  });

  it('refuses moves out of turn, on drawn lines, off the board and after the end', () => {
    let s = db.initial(1, rng);
    expect(db.validate(s, H(0), 0)).toBe('not_your_turn');
    s = db.apply(s, H(0), 1, rng);
    expect(db.validate(s, H(0), 0)).toBe('line_taken');
    expect(db.validate(s, H(20), 0)).toBe('no_such_line');
    expect(db.validate(s, V(20), 0)).toBe('no_such_line');
    let done = db.initial(0, rng);
    while (!db.outcome(done)) done = db.apply(done, freeLines(done)[0]!, db.turn(done), rng);
    expect(db.validate(done, H(0), db.turn(done))).toBe('game_over');
  });

  it('accepts only a line kind and a whole number as a move', () => {
    const parse = (v: unknown) => db.moveSchema.safeParse(v).success;
    expect(parse(H(3))).toBe(true);
    expect(parse(V(19))).toBe(true);
    expect(parse({ kind: 'd', index: 1 })).toBe(false);
    expect(parse({ kind: 'h', index: -1 })).toBe(false);
    expect(parse({ kind: 'h', index: 1.5 })).toBe(false);
    expect(parse({ kind: 'h', index: '1' })).toBe(false);
    expect(parse({ kind: 'h', index: 1, box: 0 })).toBe(false);
  });

  it('random legal games always end with 40 lines, 16 boxes and the right result', () => {
    let draws = 0;
    for (let seed = 0; seed < 300; seed++) {
      const r = seededRng(seed);
      let s = db.initial(seed % 2 === 0 ? 0 : 1, r);
      let moves = 0;
      while (!db.outcome(s)) {
        const free = freeLines(s);
        const before = s.boxes.filter((b) => b !== null).length;
        const seat = db.turn(s);
        s = db.apply(s, free[Math.floor(r() * free.length)]!, seat, r);
        const gained = s.boxes.filter((b) => b !== null).length - before;
        // The turn stays exactly when the move closed a box.
        if (!db.outcome(s)) expect(db.turn(s) === seat).toBe(gained > 0);
        expect(gained).toBeLessThanOrEqual(2);
        moves++;
      }
      expect(moves).toBe(40);
      expect(freeLines(s)).toHaveLength(0);
      const [a, b] = [boxCount(s, 0), boxCount(s, 1)];
      expect(a + b).toBe(16);
      const out = db.outcome(s)!;
      if (out.draw) {
        draws++;
        expect(a).toBe(b);
      } else expect(out.winner).toBe(a > b ? 0 : 1);
    }
    expect(draws).toBeGreaterThan(0); // 8–8 happens, and is reported as a draw
  });
});
