// Minesweeper rules: a solo game, so they run on the phone only. Pure functions, so the screen
// only draws and times; everything that decides the game is tested here.
// Cells are numbered row by row. The mines are laid on the first cell opened, away from it and
// its neighbours, so the first tap is always safe and always opens an area.

export type MinesLevel = 'easy' | 'medium' | 'hard';

/** Board size and mines for each level. At most 9 columns, so a cell stays near 40 px on a phone. */
export const MINES_LEVELS: Record<MinesLevel, { cols: number; rows: number; mines: number }> = {
  easy: { cols: 8, rows: 8, mines: 10 },
  medium: { cols: 9, rows: 11, mines: 18 },
  hard: { cols: 9, rows: 14, mines: 28 },
};

export interface MinesState {
  level: MinesLevel;
  /** Where the mines are. All false until the first cell is opened. */
  mines: boolean[];
  open: boolean[];
  flags: boolean[];
  /** Null while playing. */
  over: null | 'won' | 'lost';
  /** The mine that went off, or -1. */
  hit: number;
}

export interface MinesRevealResult {
  state: MinesState;
  /** Cells newly opened; 0 when the tap changes nothing. */
  opened: number;
  boom: boolean;
}

const size = (level: MinesLevel) => MINES_LEVELS[level].cols * MINES_LEVELS[level].rows;

export function minesNew(level: MinesLevel): MinesState {
  const none = Array<boolean>(size(level)).fill(false);
  return { level, mines: none, open: none, flags: none, over: null, hit: -1 };
}

/** The up to eight cells around cell `i`. */
export function minesNeighbours(level: MinesLevel, i: number): number[] {
  const { cols, rows } = MINES_LEVELS[level];
  const r = Math.floor(i / cols);
  const c = i % cols;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr;
      const cc = c + dc;
      if ((dr || dc) && rr >= 0 && rr < rows && cc >= 0 && cc < cols) out.push(rr * cols + cc);
    }
  }
  return out;
}

/** The number shown on an opened cell: mines touching it, diagonals included. */
export const minesCount = (s: MinesState, i: number) => minesNeighbours(s.level, i).filter((k) => s.mines[k]).length;

/** Mines not yet flagged (can go below zero when the guest flags too many). */
export const minesLeft = (s: MinesState) => MINES_LEVELS[s.level].mines - s.flags.filter(Boolean).length;

export const minesStarted = (s: MinesState) => s.open.some(Boolean);

function layMines(level: MinesLevel, first: number, rng: () => number): boolean[] {
  const keep = new Set([first, ...minesNeighbours(level, first)]);
  const free = [...Array(size(level)).keys()].filter((k) => !keep.has(k));
  // Partial Fisher–Yates: every set of cells equally likely.
  const { mines } = MINES_LEVELS[level];
  for (let n = 0; n < mines; n++) {
    const j = n + Math.floor(rng() * (free.length - n));
    [free[n], free[j]] = [free[j]!, free[n]!];
  }
  const out = Array<boolean>(size(level)).fill(false);
  for (const k of free.slice(0, mines)) out[k] = true;
  return out;
}

/** Opens `cells`; an empty cell (no mines around) opens its neighbours too. */
function openCells(s: MinesState, cells: number[]): MinesRevealResult {
  const open = [...s.open];
  let opened = 0;
  const stack = cells.filter((k) => !open[k] && !s.flags[k]);
  const mine = stack.find((k) => s.mines[k]);
  if (mine !== undefined) {
    open[mine] = true;
    return { state: { ...s, open, over: 'lost', hit: mine }, opened: 1, boom: true };
  }
  while (stack.length) {
    const k = stack.pop()!;
    if (open[k] || s.flags[k]) continue;
    open[k] = true;
    opened++;
    if (minesCount(s, k) === 0) for (const n of minesNeighbours(s.level, k)) if (!open[n] && !s.flags[n]) stack.push(n);
  }
  const won = s.mines.every((m, k) => m || open[k]);
  // A won board shows every mine flagged.
  const state: MinesState = won ? { ...s, open, flags: [...s.mines], over: 'won' } : { ...s, open };
  return { state, opened, boom: false };
}

/**
 * Taps cell `i` to open it. The first open lays the mines. A flagged cell does not open, so a
 * flag guards against a slip. Tapping an opened number whose flags around it already match
 * opens the rest of its neighbours (that can go off if a flag is wrong).
 */
export function minesReveal(s: MinesState, i: number, rng: () => number): MinesRevealResult {
  const none = { state: s, opened: 0, boom: false };
  if (s.over || !Number.isInteger(i) || i < 0 || i >= s.open.length || s.flags[i]) return none;
  if (s.open[i]) {
    const around = minesNeighbours(s.level, i);
    const count = minesCount(s, i);
    if (count === 0 || around.filter((k) => s.flags[k]).length !== count) return none;
    return openCells(s, around);
  }
  const state = s.mines.some(Boolean) ? s : { ...s, mines: layMines(s.level, i, rng) };
  return openCells(state, [i]);
}

/** Puts a flag on a closed cell, or takes it off. */
export function minesFlag(s: MinesState, i: number): MinesState {
  if (s.over || !Number.isInteger(i) || i < 0 || i >= s.open.length || s.open[i]) return s;
  return { ...s, flags: s.flags.map((f, k) => (k === i ? !f : f)) };
}

/**
 * Reads a game saved on the phone back, or null if it is not a sound board in play
 * (an old format, a hand-edited value, a finished game, or a board that breaks the rules).
 */
export function parseMines(raw: unknown): MinesState | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<MinesState>;
  if (typeof s.level !== 'string' || !(s.level in MINES_LEVELS)) return null;
  const level = s.level as MinesLevel;
  const n = size(level);
  const bools = (a: unknown) => (Array.isArray(a) && a.length === n && a.every((x) => typeof x === 'boolean') ? (a as boolean[]) : null);
  const mines = bools(s.mines);
  const open = bools(s.open);
  const flags = bools(s.flags);
  if (!mines || !open || !flags) return null;
  const laid = mines.filter(Boolean).length;
  if (laid === 0 ? open.some(Boolean) : laid !== MINES_LEVELS[level].mines) return null;
  if (open.some((o, k) => o && (mines[k] || flags[k]))) return null;
  if (laid > 0 && mines.every((m, k) => m || open[k])) return null;
  return { level, mines, open, flags, over: null, hit: -1 };
}
