import { describe, expect, it } from 'vitest';
import {
  LADDERS,
  SL_LAST,
  SNAKES,
  moveFrom,
  seededRng,
  snakeAndLadders as rules,
  squareCell,
  type Rng,
  type Seat,
  type SnakeAndLaddersState,
} from '../src/index.ts';

/** An rng that makes the die show `n`. */
const die = (n: number): Rng => () => (n - 1) / 6 + 0.01;
const roll = (s: SnakeAndLaddersState, seat: Seat, rng: Rng) => rules.apply(s, { roll: true }, seat, rng);

describe('snake and ladders', () => {
  it('numbers the board in a zig-zag from the bottom left', () => {
    expect(squareCell(1)).toEqual({ row: 9, col: 0 });
    expect(squareCell(10)).toEqual({ row: 9, col: 9 });
    expect(squareCell(11)).toEqual({ row: 8, col: 9 });
    expect(squareCell(20)).toEqual({ row: 8, col: 0 });
    expect(squareCell(100)).toEqual({ row: 0, col: 0 });
    const seen = new Set(Array.from({ length: 100 }, (_, i) => JSON.stringify(squareCell(i + 1))));
    expect(seen.size).toBe(100);
  });

  it('has a sound board: ladders go up, snakes go down, nothing chains or sits on 1 or 100', () => {
    for (const [a, b] of Object.entries(LADDERS)) expect(b).toBeGreaterThan(Number(a));
    for (const [a, b] of Object.entries(SNAKES)) expect(b).toBeLessThan(Number(a));
    const starts = [...Object.keys(LADDERS), ...Object.keys(SNAKES)].map(Number);
    const ends = [...Object.values(LADDERS), ...Object.values(SNAKES)];
    expect(new Set(starts).size).toBe(starts.length);
    for (const e of ends) expect(starts).not.toContain(e);
    expect(starts).not.toContain(1);
    expect(starts).not.toContain(SL_LAST);
  });

  it('both start off the board; a roll moves the roller and passes the turn', () => {
    const s0 = rules.initial(1, seededRng(1));
    expect(s0.pos).toEqual([0, 0]);
    expect(rules.turn(s0)).toBe(1);
    const s1 = roll(s0, 1, die(5));
    expect(s1.pos).toEqual([0, 5]);
    expect(s1.last).toEqual({ seat: 1, die: 5, from: 0, landed: 5, to: 5, via: null });
    expect(rules.turn(s1)).toBe(0);
    expect(s1.rolls).toBe(1);
  });

  it('the die shows every number 1–6 and nothing else', () => {
    const r = seededRng(9);
    const seen = new Set<number>();
    for (let i = 0; i < 600; i++) seen.add(roll(rules.initial(0, r), 0, r).last!.die);
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('a ladder climbs and a snake slides', () => {
    expect(moveFrom(0, 3)).toEqual({ landed: 3, to: 22, via: 'ladder' });
    expect(moveFrom(42, 5)).toEqual({ landed: 47, to: 26, via: 'snake' });
    const s = roll({ ...rules.initial(0, Math.random), pos: [92, 0] }, 0, die(6));
    expect(s.pos[0]).toBe(83); // 98 is a snake head
    expect(s.last!.via).toBe('snake');
  });

  it('reaching or passing 100 wins; nobody moves after that', () => {
    expect(moveFrom(97, 6)).toEqual({ landed: 100, to: 100, via: null });
    const s = roll({ ...rules.initial(0, Math.random), pos: [97, 50] }, 0, die(3));
    expect(rules.outcome(s)).toEqual({ winner: 0, draw: false });
    expect(rules.validate(s, { roll: true }, 1)).toBe('game_over');
  });

  it('refuses a roll out of turn and any move that is not a plain roll', () => {
    const s = rules.initial(0, Math.random);
    expect(rules.validate(s, { roll: true }, 1)).toBe('not_your_turn');
    expect(rules.validate(s, { roll: true }, 0)).toBeNull();
    expect(rules.moveSchema.safeParse({ roll: true }).success).toBe(true);
    for (const bad of [{}, { roll: false }, { roll: true, die: 6 }, { die: 6 }]) expect(rules.moveSchema.safeParse(bad).success).toBe(false);
  });

  it('property: 500 random games end with one winner, positions always on the board', () => {
    let total = 0;
    for (let g = 0; g < 500; g++) {
      const r = seededRng(2000 + g);
      let s = rules.initial((g % 2) as Seat, r);
      while (!rules.outcome(s)) {
        const seat = rules.turn(s);
        if (rules.validate(s, { roll: true }, seat)) expect.fail('a legal roll was refused');
        s = roll(s, seat, r);
        const p = s.pos[seat];
        if (p < 1 || p > 100 || LADDERS[p] !== undefined || SNAKES[p] !== undefined) expect.fail(`bad square ${p}`);
        if (s.rolls > 2000) expect.fail('game never ended');
      }
      total += s.rolls;
    }
    // Short enough for a wait: about 40 rolls for both players together on average.
    const average = total / 500;
    expect(average).toBeGreaterThan(30);
    expect(average).toBeLessThan(48);
  });
});
