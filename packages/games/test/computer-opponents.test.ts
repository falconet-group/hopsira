import { describe, expect, it } from 'vitest';
import {
  chooseCell,
  chooseLine,
  dotsAndBoxes,
  seededRng,
  ticTacToe,
  type AiLevel,
  type DotsAndBoxesMove,
  type DotsAndBoxesState,
  type Seat,
  type TicTacToeState,
} from '../src/index.ts';

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);

describe('tic-tac-toe computer', () => {
  const rng = seededRng(7);

  it('Zor never loses, whatever the other player does and whoever starts', () => {
    // Walk every game the other player could play against it.
    let games = 0;
    const walk = (s: TicTacToeState, cpu: Seat) => {
      const out = ticTacToe.outcome(s);
      if (out) {
        games++;
        expect(out.winner === other(cpu)).toBe(false);
        return;
      }
      if (s.next === cpu) return walk(ticTacToe.apply(s, { cell: chooseCell(s.cells, cpu, 'hard', rng) }, cpu, rng), cpu);
      for (let i = 0; i < 9; i++) if (s.cells[i] === null) walk(ticTacToe.apply(s, { cell: i }, s.next, rng), cpu);
    };
    walk(ticTacToe.initial(0, rng), 1);
    walk(ticTacToe.initial(1, rng), 1);
    expect(games).toBeGreaterThan(100);
  });

  it('Orta takes a win, and blocks one', () => {
    // X X . / O O . / . . .  with O (1) to play: O wins on 5 rather than blocking on 2.
    const win = [0, 0, null, 1, 1, null, null, null, null] as (Seat | null)[];
    expect(chooseCell(win, 1, 'medium', rng)).toBe(5);
    // X X . / O . . / . . .  with O to play: it must block on 2.
    const block = [0, 0, null, 1, null, null, null, null, null] as (Seat | null)[];
    for (let k = 0; k < 20; k++) expect(chooseCell(block, 1, 'medium', seededRng(k))).toBe(2);
  });

  it('always plays a free cell', () => {
    const cells = [0, 1, 0, 1, null, 0, 1, 0, 1] as (Seat | null)[];
    for (const level of ['easy', 'medium', 'hard'] as AiLevel[]) expect(chooseCell(cells, 0, level, rng)).toBe(4);
  });

  it('the levels are really different: Orta beats Kolay far more often than it loses', () => {
    const r = playTtt('medium', 'easy', 200);
    expect(r.a).toBeGreaterThan(r.b * 3);
  });
});

function playTtt(a: AiLevel, b: AiLevel, games: number) {
  const rng = seededRng(11);
  const score = { a: 0, b: 0 };
  for (let n = 0; n < games; n++) {
    let s = ticTacToe.initial((n % 2) as Seat, rng);
    while (!ticTacToe.outcome(s)) s = ticTacToe.apply(s, { cell: chooseCell(s.cells, s.next, s.next === 0 ? a : b, rng) }, s.next, rng);
    const w = ticTacToe.outcome(s)!.winner;
    if (w === 0) score.a++;
    if (w === 1) score.b++;
  }
  return score;
}

/** A 4 × 4 board with every line drawn except these; fully drawn boxes belong to seat 0. */
function position(undrawn: DotsAndBoxesMove[], next: Seat): DotsAndBoxesState {
  const s = dotsAndBoxes.initial(next, Math.random);
  const gap = (kind: 'h' | 'v', index: number) => undrawn.some((m) => m.kind === kind && m.index === index);
  const h = s.h.map((_, i) => (gap('h', i) ? null : 0)) as (Seat | null)[];
  const v = s.v.map((_, i) => (gap('v', i) ? null : 0)) as (Seat | null)[];
  const boxes = s.boxes.map((_, i) => {
    const r = Math.floor(i / 4);
    const c = i % 4;
    const full = h[r * 4 + c] !== null && h[(r + 1) * 4 + c] !== null && v[r * 5 + c] !== null && v[r * 5 + c + 1] !== null;
    return full ? (0 as Seat) : null;
  });
  return { ...s, h, v, boxes, next };
}

// The bottom row of boxes as one open chain of four: its five vertical lines are missing.
const chainOfFour: DotsAndBoxesMove[] = [15, 16, 17, 18, 19].map((index) => ({ kind: 'v', index }));

describe('dots-and-boxes computer', () => {
  const rng = seededRng(3);

  it('Orta and Zor take a box they can close', () => {
    // Only box (0,0) is missing its top line; the rest of the board is open lines elsewhere.
    const s = position([{ kind: 'h', index: 0 }, ...chainOfFour], 1);
    for (const level of ['medium', 'hard'] as AiLevel[]) expect(chooseLine(s, 1, level, rng)).toEqual({ kind: 'h', index: 0 });
  });

  it('Orta and Zor never draw a third side while a safe line exists', () => {
    for (let k = 0; k < 30; k++) {
      const r = seededRng(k);
      let s = dotsAndBoxes.initial(0, r);
      // Play a few safe opening lines, then check the next choice is still safe.
      for (let i = 0; i < 6; i++) s = dotsAndBoxes.apply(s, chooseLine(s, s.next, 'medium', r), s.next, r);
      for (const level of ['medium', 'hard'] as AiLevel[]) {
        const m = chooseLine(s, s.next, level, r);
        const after = dotsAndBoxes.apply(s, m, s.next, r);
        const threeSided = after.boxes.some((b, i) => {
          if (b !== null) return false;
          const row = Math.floor(i / 4);
          const c = i % 4;
          return [after.h[row * 4 + c], after.h[(row + 1) * 4 + c], after.v[row * 5 + c], after.v[row * 5 + c + 1]].filter((x) => x !== null).length === 3;
        });
        expect(threeSided).toBe(false);
      }
    }
  });

  it('Zor, forced to give boxes away, gives the fewest', () => {
    // A chain of four, and box (0,0) open on its top and left edges: opening (0,0) costs 1 box.
    const s = position([...chainOfFour, { kind: 'h', index: 0 }, { kind: 'v', index: 0 }], 1);
    for (let k = 0; k < 10; k++) {
      const m = chooseLine(s, 1, 'hard', seededRng(k));
      expect((m.kind === 'h' && m.index === 0) || (m.kind === 'v' && m.index === 0)).toBe(true);
    }
  });

  it('Zor leaves the last two boxes of a chain to keep control; Orta takes them', () => {
    // Boxes (0,2) and (0,3) are the end of a chain: (0,2) can be closed by the line between them,
    // (0,3) still lacks its right edge. A chain of four waits in the bottom row.
    const s = position([{ kind: 'v', index: 3 }, { kind: 'v', index: 4 }, ...chainOfFour], 1);
    expect(chooseLine(s, 1, 'hard', rng)).toEqual({ kind: 'v', index: 4 });
    expect(chooseLine(s, 1, 'medium', rng)).toEqual({ kind: 'v', index: 3 });
  });

  it('the levels are really different: Zor beats Orta, and Orta beats Kolay, most of the time', () => {
    const hm = playDab('hard', 'medium', 60);
    expect(hm.a).toBeGreaterThan(hm.b * 2);
    const me = playDab('medium', 'easy', 60);
    expect(me.a).toBeGreaterThan(me.b * 2);
  });
});

function playDab(a: AiLevel, b: AiLevel, games: number) {
  const rng = seededRng(5);
  const score = { a: 0, b: 0 };
  for (let n = 0; n < games; n++) {
    let s = dotsAndBoxes.initial((n % 2) as Seat, rng);
    while (!dotsAndBoxes.outcome(s)) s = dotsAndBoxes.apply(s, chooseLine(s, s.next, s.next === 0 ? a : b, rng), s.next, rng);
    const w = dotsAndBoxes.outcome(s)!.winner;
    if (w === 0) score.a++;
    if (w === 1) score.b++;
  }
  return score;
}
