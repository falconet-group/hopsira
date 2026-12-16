import { describe, expect, it } from 'vitest';
import { formatClock, GAMES, readBest, recordBest, seededRng, Stopwatch } from '../src/index.ts';

class MemoryStore {
  data = new Map<string, string>();
  getItem = (k: string) => this.data.get(k) ?? null;
  setItem = (k: string, v: string) => void this.data.set(k, v);
}

describe('registry', () => {
  it('lists the eight games, four of each mode', () => {
    expect(GAMES).toHaveLength(8);
    expect(GAMES.filter((g) => g.mode === 'versus')).toHaveLength(4);
    expect(new Set(GAMES.map((g) => g.key)).size).toBe(8);
  });
});

describe('stopwatch', () => {
  it('stops counting while paused', () => {
    let t = 1000;
    const w = new Stopwatch(() => t);
    w.start();
    t += 500;
    w.pause();
    t += 10_000;
    expect(w.elapsed()).toBe(500);
    w.start();
    t += 250;
    expect(w.elapsed()).toBe(750);
    w.reset();
    expect(w.elapsed()).toBe(0);
  });
});

describe('personal bests', () => {
  it('keeps the higher score or the lower time per game and variant', () => {
    const s = new MemoryStore();
    expect(recordBest(s, '2048', 100, 'higher')).toEqual({ best: 100, isNew: true });
    expect(recordBest(s, '2048', 80, 'higher')).toEqual({ best: 100, isNew: false });
    expect(recordBest(s, 'minesweeper', 90_000, 'lower', 'easy')).toEqual({ best: 90_000, isNew: true });
    expect(recordBest(s, 'minesweeper', 60_000, 'lower', 'easy')).toEqual({ best: 60_000, isNew: true });
    expect(readBest(s, 'minesweeper', 'hard')).toBeNull();
    expect(readBest(s, 'minesweeper', 'easy')).toBe(60_000);
  });

  it('survives blocked storage', () => {
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(readBest(blocked, 'snake')).toBeNull();
    expect(recordBest(blocked, 'snake', 5, 'higher')).toEqual({ best: 5, isNew: true });
  });
});

describe('helpers', () => {
  it('seeded randomness repeats', () => {
    const a = seededRng(42);
    const b = seededRng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('formats clocks', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(65_400)).toBe('1:05');
    expect(formatClock(3_725_000)).toBe('1:02:05');
  });
});
