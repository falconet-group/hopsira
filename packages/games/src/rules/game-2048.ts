// 2048 rules: a solo game, so they run on the phone only. Pure functions, so the screen only
// draws and animates; everything that decides the game is tested here.
// Cells are numbered row by row from the top left: index = row * size + col.
// Every tile has an id that stays the same while it slides, so the screen can animate it.

export type Dir2048 = 'up' | 'down' | 'left' | 'right';

export interface Tile2048 {
  id: number;
  value: number;
  cell: number;
}

export interface State2048 {
  size: number;
  tiles: Tile2048[];
  score: number;
  /** The id the next new tile gets. */
  nextId: number;
  /** A 2048 tile has been made at least once (the game then goes on if the guest wants). */
  won: boolean;
  /** No move changes the board. */
  over: boolean;
}

export interface Move2048Result {
  state: State2048;
  /** False when nothing could slide that way; the board is then unchanged and no tile is added. */
  moved: boolean;
  /** Points from this move: the sum of the tiles made by merging. */
  gained: number;
  /** Tiles made by merging on this move. */
  merged: Tile2048[];
  /** Tiles that slid into a merge and are gone, with `cell` set to where they ended. */
  absorbed: Tile2048[];
  /** The tile added after the move, if any. */
  added: Tile2048 | null;
  /** This move made the first 2048 tile of the game. */
  reached: boolean;
}

export const SIZE_2048 = 4;
export const GOAL_2048 = 2048;
/** One new tile in ten is a 4, the rest are 2s. */
const FOUR_CHANCE = 0.1;

/** A new tile (2, or 4 one time in ten) on a random empty cell, or null on a full board. */
export function addTile2048(s: State2048, rng: () => number): { state: State2048; added: Tile2048 | null } {
  const taken = new Set(s.tiles.map((t) => t.cell));
  const free: number[] = [];
  for (let i = 0; i < s.size * s.size; i++) if (!taken.has(i)) free.push(i);
  if (!free.length) return { state: s, added: null };
  const cell = free[Math.floor(rng() * free.length)]!;
  const added = { id: s.nextId, value: rng() < FOUR_CHANCE ? 4 : 2, cell };
  return { state: { ...s, tiles: [...s.tiles, added], nextId: s.nextId + 1 }, added };
}

/** An empty board with two starting tiles. */
export function initial2048(rng: () => number, size = SIZE_2048): State2048 {
  let s: State2048 = { size, tiles: [], score: 0, nextId: 1, won: false, over: false };
  s = addTile2048(s, rng).state;
  s = addTile2048(s, rng).state;
  return s;
}

/** The cells of each line in the order tiles slide: the first cell is the wall they slide to. */
function lines(size: number, dir: Dir2048): number[][] {
  const out: number[][] = [];
  for (let a = 0; a < size; a++) {
    const line: number[] = [];
    for (let b = 0; b < size; b++) {
      const k = dir === 'left' || dir === 'up' ? b : size - 1 - b;
      line.push(dir === 'left' || dir === 'right' ? a * size + k : k * size + a);
    }
    out.push(line);
  }
  return out;
}

/** True when some move would change the board: an empty cell, or two equal neighbours. */
export function canMove2048(s: State2048): boolean {
  const n = s.size;
  if (s.tiles.length < n * n) return true;
  const grid = new Map(s.tiles.map((t) => [t.cell, t.value]));
  for (let i = 0; i < n * n; i++) {
    const v = grid.get(i);
    if (i % n < n - 1 && grid.get(i + 1) === v) return true;
    if (i + n < n * n && grid.get(i + n) === v) return true;
  }
  return false;
}

/**
 * Slides every tile as far as it goes. Two equal tiles that meet merge into one of double the
 * value; a tile merges at most once a move, and the pair nearest the wall merges first, so
 * 2 2 2 2 → 4 4, and 4 4 8 → 8 8, not 16. If anything moved, one new tile is added.
 */
export function move2048(s: State2048, dir: Dir2048, rng: () => number): Move2048Result {
  const none: Move2048Result = { state: s, moved: false, gained: 0, merged: [], absorbed: [], added: null, reached: false };
  if (s.over) return none;
  const byCell = new Map(s.tiles.map((t) => [t.cell, t]));
  const tiles: Tile2048[] = [];
  const merged: Tile2048[] = [];
  const absorbed: Tile2048[] = [];
  let nextId = s.nextId;
  let gained = 0;
  let moved = false;

  for (const line of lines(s.size, dir)) {
    let at = 0;
    /** The last tile placed in this line, while it may still take a merge. */
    let open: { tile: Tile2048; from: Tile2048 } | null = null;
    for (const cell of line) {
      const t = byCell.get(cell);
      if (!t) continue;
      if (open && open.tile.value === t.value) {
        // Merge into the tile before it: both slide to its cell and become one new tile.
        const target = open.tile.cell;
        const made = { id: nextId++, value: t.value * 2, cell: target };
        tiles[tiles.indexOf(open.tile)] = made;
        merged.push(made);
        absorbed.push({ ...open.from, cell: target }, { ...t, cell: target });
        gained += made.value;
        moved = true;
        open = null;
        continue;
      }
      const placed = { ...t, cell: line[at++]! };
      if (placed.cell !== t.cell) moved = true;
      tiles.push(placed);
      open = { tile: placed, from: t };
    }
  }
  if (!moved) return none;

  const reached = !s.won && merged.some((t) => t.value >= GOAL_2048);
  let state: State2048 = { ...s, tiles, nextId, score: s.score + gained, won: s.won || reached };
  const add = addTile2048(state, rng);
  state = add.state;
  state = { ...state, over: !canMove2048(state) };
  return { state, moved, gained, merged, absorbed, added: add.added, reached };
}

/** The biggest tile on the board. */
export const maxTile2048 = (s: State2048) => s.tiles.reduce((m, t) => Math.max(m, t.value), 0);

/**
 * Reads a game saved on the phone back, or null if it is not a sound 2048 board
 * (an old format, a hand-edited value, or a board that breaks the rules).
 */
export function parse2048(raw: unknown): State2048 | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<State2048>;
  const size = s.size;
  if (size !== SIZE_2048 || !Array.isArray(s.tiles) || typeof s.score !== 'number' || s.score < 0) return null;
  if (typeof s.nextId !== 'number' || typeof s.won !== 'boolean') return null;
  const cells = new Set<number>();
  const ids = new Set<number>();
  for (const t of s.tiles as unknown[]) {
    const { id, value, cell } = (t ?? {}) as Partial<Tile2048>;
    if (!Number.isInteger(id) || !Number.isInteger(cell) || !Number.isInteger(value)) return null;
    if (cell! < 0 || cell! >= size * size || cells.has(cell!) || ids.has(id!) || id! >= s.nextId) return null;
    if (value! < 2 || (value! & (value! - 1)) !== 0) return null;
    cells.add(cell!);
    ids.add(id!);
  }
  const tiles = (s.tiles as Tile2048[]).map(({ id, value, cell }) => ({ id, value, cell }));
  const state: State2048 = { size, tiles, score: s.score, nextId: s.nextId, won: s.won, over: false };
  return { ...state, over: !canMove2048(state) };
}
