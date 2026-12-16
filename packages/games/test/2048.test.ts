import { describe, expect, it } from 'vitest';
import {
  addTile2048,
  canMove2048,
  initial2048,
  maxTile2048,
  move2048,
  parse2048,
  seededRng,
  type Dir2048,
  type State2048,
} from '../src/index.ts';

/** A board from rows of values (0 = empty), ids 1, 2, 3… in reading order. */
function board(rows: number[][], extra: Partial<State2048> = {}): State2048 {
  const tiles = rows.flat().flatMap((value, cell) => (value ? [{ value, cell }] : [])).map((t, i) => ({ id: i + 1, ...t }));
  return { size: 4, tiles, score: 0, nextId: tiles.length + 1, won: false, over: false, ...extra };
}

/** The board as rows of values, 0 for empty. */
function rows(s: State2048): number[][] {
  const out = Array.from({ length: s.size }, () => Array<number>(s.size).fill(0));
  for (const t of s.tiles) out[Math.floor(t.cell / s.size)]![t.cell % s.size] = t.value;
  return out;
}

/** Moves without the new tile, to check the slide itself. */
const noAdd = (s: State2048) => ({ ...s, tiles: s.tiles.filter((t) => t.id < s.nextId - 1) });
const slide = (r: number[][], dir: Dir2048) => {
  const res = move2048(board(r), dir, seededRng(3));
  return { ...res, rows: rows(noAdd(res.state)) };
};

describe('2048', () => {
  it('starts with two tiles of 2 or 4 on different cells', () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = initial2048(seededRng(seed));
      expect(s.tiles).toHaveLength(2);
      expect(new Set(s.tiles.map((t) => t.cell)).size).toBe(2);
      for (const t of s.tiles) expect([2, 4]).toContain(t.value);
      expect(s.score).toBe(0);
      expect(s.over).toBe(false);
    }
  });

  it('new tiles are mostly 2s, about one in ten a 4', () => {
    const rng = seededRng(11);
    let fours = 0;
    for (let i = 0; i < 2000; i++) if (addTile2048(board([[0]]), rng).added!.value === 4) fours++;
    expect(fours).toBeGreaterThan(140);
    expect(fours).toBeLessThan(260);
  });

  it('slides tiles to the wall in each direction', () => {
    const r = [
      [0, 2, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 4, 0],
      [0, 0, 0, 0],
    ];
    expect(slide(r, 'left').rows).toEqual([[2, 0, 0, 0], [0, 0, 0, 0], [4, 0, 0, 0], [0, 0, 0, 0]]);
    expect(slide(r, 'right').rows).toEqual([[0, 0, 0, 2], [0, 0, 0, 0], [0, 0, 0, 4], [0, 0, 0, 0]]);
    expect(slide(r, 'up').rows).toEqual([[0, 2, 4, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    expect(slide(r, 'down').rows).toEqual([[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 2, 4, 0]]);
  });

  it('merges equal tiles once a move, the pair nearest the wall first', () => {
    expect(slide([[2, 2, 2, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'left').rows[0]).toEqual([4, 4, 0, 0]);
    expect(slide([[2, 2, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'left').rows[0]).toEqual([4, 2, 0, 0]);
    expect(slide([[2, 2, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'right').rows[0]).toEqual([0, 0, 2, 4]);
    expect(slide([[4, 4, 8, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'left').rows[0]).toEqual([8, 8, 0, 0]);
    expect(slide([[2, 0, 0, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'left').rows[0]).toEqual([4, 0, 0, 0]);
    expect(slide([[2, 4, 2, 4], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'left').moved).toBe(false);
  });

  it('scores the value of every merged tile and reports what slid where', () => {
    const r = slide([[2, 2, 4, 4], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'left');
    expect(r.rows[0]).toEqual([4, 8, 0, 0]);
    expect(r.gained).toBe(12);
    expect(r.state.score).toBe(12);
    expect(r.merged.map((t) => [t.value, t.cell])).toEqual([[4, 0], [8, 1]]);
    // Ids 1 and 2 (the 2s) slid into cell 0, ids 3 and 4 (the 4s) into cell 1.
    expect(r.absorbed.map((t) => [t.id, t.cell])).toEqual([[1, 0], [2, 0], [3, 1], [4, 1]]);
    // New ids, never reused.
    expect(r.merged.map((t) => t.id)).toEqual([5, 6]);
    expect(r.added!.id).toBe(7);
  });

  it('a tile keeps its id while it slides', () => {
    const r = move2048(board([[0, 0, 0, 8], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'left', seededRng(1));
    expect(r.state.tiles.find((t) => t.id === 1)).toEqual({ id: 1, value: 8, cell: 0 });
  });

  it('adds one tile after a move, none when nothing moved', () => {
    const s = board([[2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    expect(move2048(s, 'left', seededRng(1))).toMatchObject({ moved: false, added: null, state: s });
    const r = move2048(s, 'right', seededRng(1));
    expect(r.moved).toBe(true);
    expect(r.state.tiles).toHaveLength(2);
    expect(r.added!.cell).not.toBe(3);
  });

  it('ends when the board is full and no neighbours are equal', () => {
    const stuck = board([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]);
    expect(canMove2048(stuck)).toBe(false);
    expect(canMove2048(board([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 4]]))).toBe(true);
    expect(canMove2048(board([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 0, 2]]))).toBe(true);
    // A move that fills the last cell with no merge left ends the game.
    const r = move2048(board([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [0, 8, 16, 32]]), 'left', () => 0.5);
    expect(rows(r.state)[3]).toEqual([8, 16, 32, 2]);
    expect(r.state.over).toBe(true);
    // A finished game takes no more moves.
    expect(move2048({ ...stuck, over: true }, 'left', seededRng(1)).moved).toBe(false);
  });

  it('reaching 2048 is reported once, and the game can go on', () => {
    const r = move2048(board([[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'left', seededRng(2));
    expect(r.reached).toBe(true);
    expect(r.state.won).toBe(true);
    expect(maxTile2048(r.state)).toBe(2048);
    const again = move2048(board([[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], { won: true }), 'left', seededRng(2));
    expect(again.reached).toBe(false);
  });

  it('a long random game keeps the board sound until no move is left', () => {
    const rng = seededRng(99);
    let s = initial2048(rng);
    const dirs: Dir2048[] = ['up', 'left', 'down', 'right'];
    let moves = 0;
    while (!s.over && moves < 5000) {
      const r = move2048(s, dirs[Math.floor(rng() * 4)]!, rng);
      if (r.moved) {
        moves++;
        // Total value grows by exactly the added tile: merging keeps the sum.
        const sum = (x: State2048) => x.tiles.reduce((a, t) => a + t.value, 0);
        expect(sum(r.state)).toBe(sum(s) + r.added!.value);
        expect(new Set(r.state.tiles.map((t) => t.cell)).size).toBe(r.state.tiles.length);
      }
      s = r.state;
    }
    expect(s.over).toBe(true);
    expect(moves).toBeGreaterThan(20);
  });

  it('reads a saved game back, and refuses a broken one', () => {
    const s = move2048(initial2048(seededRng(5)), 'left', seededRng(5)).state;
    expect(parse2048(JSON.parse(JSON.stringify(s)))).toEqual(s);
    expect(parse2048(null)).toBeNull();
    expect(parse2048({ ...s, size: 5 })).toBeNull();
    expect(parse2048({ ...s, tiles: [{ id: 1, value: 3, cell: 0 }] })).toBeNull();
    expect(parse2048({ ...s, tiles: [{ id: 1, value: 2, cell: 0 }, { id: 2, value: 2, cell: 0 }] })).toBeNull();
    expect(parse2048({ ...s, tiles: [{ id: s.nextId, value: 2, cell: 0 }] })).toBeNull();
    expect(parse2048({ ...s, score: 'x' })).toBeNull();
  });
});
