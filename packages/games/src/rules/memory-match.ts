// Memory Match rules: a solo game, so they run on the phone only. Pure functions, so the screen
// only draws and times; everything that decides the game is tested here.
// The cards lie in a grid, numbered row by row; `faces[i]` is the picture on card i, and every
// picture is on exactly two cards.

export type MemoryLevel = 'easy' | 'medium' | 'hard';

/** Pairs, and columns of the grid, for each level: 3 × 4, 4 × 4 and 4 × 5 cards. */
export const MEMORY_LEVELS: Record<MemoryLevel, { pairs: number; cols: number }> = {
  easy: { pairs: 6, cols: 3 },
  medium: { pairs: 8, cols: 4 },
  hard: { pairs: 10, cols: 4 },
};
/** Different pictures available: enough for the hardest level. */
export const MEMORY_FACES = 10;

export interface MemoryState {
  level: MemoryLevel;
  faces: number[];
  matched: boolean[];
  /** Cards face up that are not matched yet: none, one, or a pair that did not match. */
  open: number[];
  /** Turns taken: one for every second card turned. */
  moves: number;
  over: boolean;
}

export interface MemoryFlipResult {
  state: MemoryState;
  /** False when the tap changes nothing (a matched card, or one already face up). */
  flipped: boolean;
  /** The second card made a pair. */
  pair: boolean;
  /** The second card did not match: both stay face up until hidden. */
  miss: boolean;
}

/** A shuffled grid for the level; the pictures are chosen at random from all of them. */
export function memoryDeal(level: MemoryLevel, rng: () => number): MemoryState {
  const { pairs } = MEMORY_LEVELS[level];
  const pool = shuffle([...Array(MEMORY_FACES).keys()], rng).slice(0, pairs);
  const faces = shuffle([...pool, ...pool], rng);
  return { level, faces, matched: faces.map(() => false), open: [], moves: 0, over: false };
}

/** Fisher–Yates: every order equally likely. */
function shuffle<T>(a: T[], rng: () => number): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/**
 * Turns card `i` face up. The second card of a turn counts a move and either makes a pair
 * (both stay up for good) or misses (both stay up until `memoryHide`). Tapping a third card
 * while a missed pair is still showing hides that pair first, so a quick player never waits.
 */
export function memoryFlip(s: MemoryState, i: number): MemoryFlipResult {
  const none = { state: s, flipped: false, pair: false, miss: false };
  if (s.over || !Number.isInteger(i) || i < 0 || i >= s.faces.length || s.matched[i]) return none;
  const open = s.open.length === 2 ? [] : s.open;
  if (open.includes(i)) return none;
  if (open.length === 0) return { ...none, state: { ...s, open: [i] }, flipped: true };

  const first = open[0]!;
  const moves = s.moves + 1;
  if (s.faces[first] !== s.faces[i]) return { state: { ...s, open: [first, i], moves }, flipped: true, pair: false, miss: true };
  const matched = s.matched.map((m, k) => m || k === first || k === i);
  return { state: { ...s, matched, open: [], moves, over: matched.every(Boolean) }, flipped: true, pair: true, miss: false };
}

/** Turns a missed pair face down again. */
export function memoryHide(s: MemoryState): MemoryState {
  return s.open.length === 2 ? { ...s, open: [] } : s;
}

export const memoryFound = (s: MemoryState) => s.matched.filter(Boolean).length / 2;

/**
 * Reads a game saved on the phone back, or null if it is not a sound Memory board
 * (an old format, a hand-edited value, or a board that breaks the rules).
 */
export function parseMemory(raw: unknown): MemoryState | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<MemoryState>;
  if (typeof s.level !== 'string' || !(s.level in MEMORY_LEVELS)) return null;
  const level = s.level as MemoryLevel;
  const n = MEMORY_LEVELS[level].pairs * 2;
  if (!Array.isArray(s.faces) || s.faces.length !== n || !Array.isArray(s.matched) || s.matched.length !== n) return null;
  if (!Number.isInteger(s.moves) || s.moves! < 0) return null;
  const count = new Map<number, number>();
  for (const f of s.faces as unknown[]) {
    if (!Number.isInteger(f) || (f as number) < 0 || (f as number) >= MEMORY_FACES) return null;
    count.set(f as number, (count.get(f as number) ?? 0) + 1);
  }
  if ([...count.values()].some((c) => c !== 2)) return null;
  const faces = s.faces as number[];
  const matched = (s.matched as unknown[]).map((m) => m === true);
  // A matched card's partner must be matched too.
  if (faces.some((f, i) => matched[i] && !matched[faces.findIndex((g, k) => g === f && k !== i)])) return null;
  // Any card left face up is put face down again: the guest sees a fresh turn after a reload.
  return { level, faces, matched, open: [], moves: s.moves!, over: matched.every(Boolean) };
}
