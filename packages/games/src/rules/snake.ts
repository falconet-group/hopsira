// Snake rules (spec 11 §3): a solo game, so they run on the phone only. Pure functions, so the
// screen only draws and times; everything that decides the game is tested here.
// Cells are numbered row by row from the top left: index = row * size + col.

export type SnakeDir = 'up' | 'down' | 'left' | 'right';

export interface SnakeState {
  size: number;
  /** Cells of the snake, head first. */
  body: number[];
  dir: SnakeDir;
  /** Turns waiting for the next steps, at most two, so a quick "up, left" is not lost. */
  queue: SnakeDir[];
  food: number;
  score: number;
  /** Walls wrap to the other side instead of ending the game (off by default). */
  wrap: boolean;
  over: boolean;
}

export const SNAKE_MIN_SIZE = 12;
export const SNAKE_MAX_SIZE = 18;
/** Milliseconds per step at the start, and the fastest it gets. */
export const SNAKE_START_MS = 170;
export const SNAKE_FASTEST_MS = 75;
/** Speed rises every this many points. */
export const SNAKE_SPEEDUP_EVERY = 5;
const SPEEDUP_MS = 12;

const OPPOSITE: Record<SnakeDir, SnakeDir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
const DELTA: Record<SnakeDir, [number, number]> = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };

/** Board size for a board this many pixels wide: cells of at least 20 px, 12 to 18 a side. */
export function snakeSizeFor(widthPx: number): number {
  return Math.max(SNAKE_MIN_SIZE, Math.min(SNAKE_MAX_SIZE, Math.floor(widthPx / 22)));
}

export function snakeStepMs(score: number): number {
  return Math.max(SNAKE_FASTEST_MS, SNAKE_START_MS - Math.floor(score / SNAKE_SPEEDUP_EVERY) * SPEEDUP_MS);
}

/** A free cell for the food, or -1 when the snake fills the board. */
export function placeFood(size: number, body: readonly number[], rng: () => number): number {
  const taken = new Set(body);
  const free = size * size - taken.size;
  if (free <= 0) return -1;
  let pick = Math.floor(rng() * free);
  for (let i = 0; i < size * size; i++) {
    if (taken.has(i)) continue;
    if (pick-- === 0) return i;
  }
  return -1;
}

/** A three-cell snake in the middle of the left half, heading right. */
export function snakeInitial(size: number, rng: () => number, wrap = false): SnakeState {
  const row = Math.floor(size / 2);
  const col = Math.floor(size / 3);
  const body = [row * size + col, row * size + col - 1, row * size + col - 2];
  return { size, body, dir: 'right', queue: [], food: placeFood(size, body, rng), score: 0, wrap, over: false };
}

/** Queue a turn. Reversing onto the snake's own neck, or repeating the current way, is ignored. */
export function snakeTurn(s: SnakeState, dir: SnakeDir): SnakeState {
  if (s.over || s.queue.length >= 2) return s;
  const last = s.queue.at(-1) ?? s.dir;
  if (dir === last || dir === OPPOSITE[last]) return s;
  return { ...s, queue: [...s.queue, dir] };
}

export interface SnakeStepResult {
  state: SnakeState;
  ate: boolean;
  crashed: boolean;
}

/** One step forward: eat, grow, or crash into a wall or the snake itself. */
export function snakeStep(s: SnakeState, rng: () => number): SnakeStepResult {
  if (s.over) return { state: s, ate: false, crashed: false };
  const [dir, ...queue] = s.queue.length ? s.queue : [s.dir];
  const { size } = s;
  const head = s.body[0]!;
  let r = Math.floor(head / size) + DELTA[dir!][0];
  let c = (head % size) + DELTA[dir!][1];
  const outside = r < 0 || r >= size || c < 0 || c >= size;
  if (outside && !s.wrap) return { state: { ...s, dir: dir!, queue, over: true }, ate: false, crashed: true };
  r = (r + size) % size;
  c = (c + size) % size;
  const next = r * size + c;
  const ate = next === s.food;
  // The tail moves away this step unless the snake grows, so moving into it is allowed.
  const keep = ate ? s.body : s.body.slice(0, -1);
  if (keep.includes(next)) return { state: { ...s, dir: dir!, queue, over: true }, ate: false, crashed: true };
  const body = [next, ...keep];
  const food = ate ? placeFood(size, body, rng) : s.food;
  // A full board ends the game too: nowhere left to go.
  const over = ate && food === -1;
  return { state: { ...s, body, dir: dir!, queue, food, score: s.score + (ate ? 1 : 0), over }, ate, crashed: false };
}
