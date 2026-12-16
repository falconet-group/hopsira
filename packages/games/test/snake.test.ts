import { describe, expect, it } from 'vitest';
import {
  placeFood,
  seededRng,
  snakeInitial,
  snakeSizeFor,
  snakeStep,
  snakeStepMs,
  snakeTurn,
  type SnakeDir,
  type SnakeState,
} from '../src/index.ts';

const rng = seededRng(7);
const at = (s: SnakeState, r: number, c: number) => r * s.size + c;
/** A board with the food somewhere out of the way, unless placed. */
const board = (over: Partial<SnakeState> = {}): SnakeState => ({ ...snakeInitial(12, rng), food: 0, ...over });

describe('snake', () => {
  it('starts with three cells heading right, food on a free cell', () => {
    const s = snakeInitial(12, seededRng(1));
    expect(s.body).toEqual([at(s, 6, 4), at(s, 6, 3), at(s, 6, 2)]);
    expect(s.dir).toBe('right');
    expect(s.body).not.toContain(s.food);
    expect(s.score).toBe(0);
  });

  it('moves one cell a step, the tail following', () => {
    const s = board();
    const { state, ate, crashed } = snakeStep(s, rng);
    expect([ate, crashed]).toEqual([false, false]);
    expect(state.body).toEqual([at(s, 6, 5), at(s, 6, 4), at(s, 6, 3)]);
  });

  it('eats: grows by one, scores, and puts new food on a free cell', () => {
    const s = board({ food: at(board(), 6, 5) });
    const { state, ate } = snakeStep(s, rng);
    expect(ate).toBe(true);
    expect(state.score).toBe(1);
    expect(state.body).toHaveLength(4);
    expect(state.body).not.toContain(state.food);
  });

  it('turns, ignores reversing onto itself, and keeps two quick turns', () => {
    let s = board();
    expect(snakeTurn(s, 'left')).toBe(s); // straight back: ignored
    expect(snakeTurn(s, 'right')).toBe(s); // already going that way
    s = snakeTurn(snakeTurn(s, 'up'), 'left');
    expect(s.queue).toEqual(['up', 'left']);
    expect(snakeTurn(s, 'down')).toBe(s); // at most two waiting
    s = snakeStep(s, rng).state;
    expect(s.body[0]).toBe(at(s, 5, 4));
    s = snakeStep(s, rng).state;
    expect(s.body[0]).toBe(at(s, 5, 3));
    expect(s.dir).toBe('left');
  });

  it('a wall ends the game, unless walls wrap', () => {
    const edge = board({ body: [at(board(), 0, 5), at(board(), 1, 5), at(board(), 2, 5)], dir: 'up' });
    const hit = snakeStep(edge, rng);
    expect(hit.crashed).toBe(true);
    expect(hit.state.over).toBe(true);
    expect(snakeStep(hit.state, rng).state).toBe(hit.state); // nothing moves after the end
    const wrapped = snakeStep({ ...edge, wrap: true }, rng);
    expect(wrapped.crashed).toBe(false);
    expect(wrapped.state.body[0]).toBe(at(edge, 11, 5));
  });

  it('running into itself ends the game; moving into the tail as it leaves does not', () => {
    const s0 = board();
    // A loop of four: head at (5,5) heading down into (6,5), the tail cell, which moves away.
    const loop = board({ body: [at(s0, 5, 5), at(s0, 5, 4), at(s0, 6, 4), at(s0, 6, 5)], dir: 'down' });
    expect(snakeStep(loop, rng).crashed).toBe(false);
    const longer = board({ body: [at(s0, 5, 5), at(s0, 5, 4), at(s0, 6, 4), at(s0, 6, 5), at(s0, 6, 6)], dir: 'down' });
    expect(snakeStep(longer, rng).crashed).toBe(true);
  });

  it('speeds up every five points, down to a floor', () => {
    expect(snakeStepMs(0)).toBe(170);
    expect(snakeStepMs(4)).toBe(170);
    expect(snakeStepMs(5)).toBe(158);
    expect(snakeStepMs(10)).toBe(146);
    expect(snakeStepMs(500)).toBe(75);
  });

  it('sizes the board to the screen: 12 to 18 cells, each at least 20 px', () => {
    expect(snakeSizeFor(200)).toBe(12);
    expect(snakeSizeFor(328)).toBe(14);
    expect(snakeSizeFor(488)).toBe(18);
    for (const w of [264, 300, 328, 360, 400, 488]) expect(w / snakeSizeFor(w)).toBeGreaterThanOrEqual(20);
  });

  it('places food only on free cells, and reports a full board', () => {
    expect(placeFood(2, [0, 1, 2], rng)).toBe(3);
    expect(placeFood(2, [0, 1, 2, 3], rng)).toBe(-1);
  });

  it('property: 300 random games never overlap, leave the board or lose a cell', () => {
    const dirs: SnakeDir[] = ['up', 'down', 'left', 'right'];
    for (let g = 0; g < 300; g++) {
      const r = seededRng(1000 + g);
      let s = snakeInitial(12, r, g % 2 === 0);
      for (let i = 0; i < 400 && !s.over; i++) {
        if (r() < 0.3) s = snakeTurn(s, dirs[Math.floor(r() * 4)]!);
        const len = s.body.length;
        const { state, ate } = snakeStep(s, r);
        s = state;
        if (s.over) break;
        const ok =
          new Set(s.body).size === s.body.length &&
          s.body.every((c) => c >= 0 && c < 144) &&
          s.body.length === len + (ate ? 1 : 0) &&
          s.score === s.body.length - 3 &&
          !s.body.includes(s.food);
        if (!ok) expect.fail(`game ${g}, step ${i}: ${JSON.stringify(s)}`);
      }
    }
  });
});
