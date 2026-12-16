import { describe, expect, it } from 'vitest';
import {
  MEMORY_FACES,
  MEMORY_LEVELS,
  memoryDeal,
  memoryFlip,
  memoryFound,
  memoryHide,
  parseMemory,
  seededRng,
  type MemoryLevel,
  type MemoryState,
} from '../src/index.ts';

/** A known board: faces 0 0 1 1 2 2 … on the easy level, unless given. */
const board = (faces = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5], level: MemoryLevel = 'easy'): MemoryState => ({
  level,
  faces,
  matched: faces.map(() => false),
  open: [],
  moves: 0,
  over: false,
});
const flips = (s: MemoryState, ...cards: number[]) => cards.reduce((x, i) => memoryFlip(x, i).state, s);

describe('memory match', () => {
  it('deals every picture on exactly two cards, at each level', () => {
    for (const level of Object.keys(MEMORY_LEVELS) as MemoryLevel[]) {
      const { pairs } = MEMORY_LEVELS[level];
      for (let seed = 1; seed < 30; seed++) {
        const s = memoryDeal(level, seededRng(seed));
        expect(s.faces).toHaveLength(pairs * 2);
        const count = new Map<number, number>();
        for (const f of s.faces) count.set(f, (count.get(f) ?? 0) + 1);
        expect(count.size).toBe(pairs);
        expect([...count.values()].every((c) => c === 2)).toBe(true);
        expect(s.faces.every((f) => f >= 0 && f < MEMORY_FACES)).toBe(true);
        expect(s).toMatchObject({ level, open: [], moves: 0, over: false });
      }
    }
  });

  it('shuffles: a card position holds every picture about equally often', () => {
    const rng = seededRng(5);
    const seen = new Map<number, number>();
    for (let i = 0; i < 3000; i++) {
      const f = memoryDeal('hard', rng).faces[0]!;
      seen.set(f, (seen.get(f) ?? 0) + 1);
    }
    expect(seen.size).toBe(MEMORY_FACES);
    for (const c of seen.values()) expect(c).toBeGreaterThan(220);
  });

  it('two equal cards make a pair, stay up and count one move', () => {
    const r1 = memoryFlip(board(), 0);
    expect(r1).toMatchObject({ flipped: true, pair: false, miss: false });
    expect(r1.state.open).toEqual([0]);
    const r2 = memoryFlip(r1.state, 1);
    expect(r2).toMatchObject({ flipped: true, pair: true, miss: false });
    expect(r2.state.matched.slice(0, 3)).toEqual([true, true, false]);
    expect(r2.state.open).toEqual([]);
    expect(r2.state.moves).toBe(1);
    expect(memoryFound(r2.state)).toBe(1);
  });

  it('two different cards miss and stay up until hidden', () => {
    const r = memoryFlip(memoryFlip(board(), 0).state, 2);
    expect(r).toMatchObject({ pair: false, miss: true });
    expect(r.state.open).toEqual([0, 2]);
    expect(r.state.moves).toBe(1);
    expect(memoryHide(r.state).open).toEqual([]);
    expect(memoryHide(memoryFlip(board(), 0).state).open).toEqual([0]);
  });

  it('a third tap hides a missed pair and turns the new card at once', () => {
    const s = flips(board(), 0, 2);
    const r = memoryFlip(s, 4);
    expect(r.flipped).toBe(true);
    expect(r.state.open).toEqual([4]);
    // Tapping a card of the missed pair also starts a fresh turn with it.
    expect(memoryFlip(s, 2).state.open).toEqual([2]);
  });

  it('ignores matched cards, the card already up, and cards off the board', () => {
    const s = flips(board(), 0, 1, 2);
    for (const i of [0, 1, 2, -1, 12, 1.5]) {
      const r = memoryFlip(s, i);
      expect(r.flipped).toBe(false);
      expect(r.state).toBe(s);
    }
  });

  it('the game ends when the last pair is found', () => {
    const s = flips(board(), 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10);
    expect(s.over).toBe(false);
    const end = memoryFlip(s, 11).state;
    expect(end.over).toBe(true);
    expect(end.moves).toBe(6);
    expect(memoryFound(end)).toBe(6);
    expect(memoryFlip(end, 0).flipped).toBe(false);
  });

  it('a random player always finishes, never in fewer moves than pairs', () => {
    const rng = seededRng(42);
    for (let g = 0; g < 200; g++) {
      let s = memoryDeal('hard', rng);
      let taps = 0;
      while (!s.over && taps < 10_000) {
        s = memoryFlip(s, Math.floor(rng() * s.faces.length)).state;
        taps++;
      }
      expect(s.over).toBe(true);
      expect(s.moves).toBeGreaterThanOrEqual(10);
      expect(s.matched.every(Boolean)).toBe(true);
    }
  });

  it('reads a saved game back face down, and refuses a broken one', () => {
    const s = flips(memoryDeal('medium', seededRng(3)), 0);
    const back = parseMemory(JSON.parse(JSON.stringify(s)))!;
    expect(back).toEqual({ ...s, open: [] });
    expect(parseMemory(null)).toBeNull();
    expect(parseMemory({ ...s, level: 'huge' })).toBeNull();
    expect(parseMemory({ ...s, faces: s.faces.slice(1) })).toBeNull();
    expect(parseMemory({ ...s, faces: s.faces.map(() => 0) })).toBeNull();
    expect(parseMemory({ ...s, moves: -1 })).toBeNull();
    // Only one card of a pair marked as found.
    const b = board();
    expect(parseMemory({ ...b, matched: b.matched.map((_, i) => i === 0) })).toBeNull();
    expect(parseMemory({ ...b, matched: b.matched.map((_, i) => i < 2) })).toMatchObject({ over: false });
  });
});
