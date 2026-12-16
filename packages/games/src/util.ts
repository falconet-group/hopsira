// Small helpers shared by the games: seeded randomness, a stopwatch that can pause,
// and personal bests kept on the phone.

/** mulberry32: a tiny seeded generator, for repeatable boards in tests and daily puzzles. */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Elapsed time that stops while paused (Ready takeover, page hidden, pause button). */
export class Stopwatch {
  private startedAt: number | null = null;
  private banked = 0;

  constructor(private now: () => number = () => Date.now()) {}

  get running() {
    return this.startedAt !== null;
  }

  start() {
    if (this.startedAt === null) this.startedAt = this.now();
  }

  pause() {
    if (this.startedAt === null) return;
    this.banked += this.now() - this.startedAt;
    this.startedAt = null;
  }

  reset() {
    this.startedAt = null;
    this.banked = 0;
  }

  elapsed(): number {
    return this.banked + (this.startedAt === null ? 0 : this.now() - this.startedAt);
  }
}

/** Minimal storage so the same code works with localStorage and in tests. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type Better = 'higher' | 'lower';

const bestKey = (game: string, variant: string) => `hopsira.games.best.${game}${variant ? `.${variant}` : ''}`;

export function readBest(store: KeyValueStore | null, game: string, variant = ''): number | null {
  try {
    const raw = store?.getItem(bestKey(game, variant));
    const n = raw === null || raw === undefined ? NaN : Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null; // storage blocked (private mode)
  }
}

/** Saves `value` if it beats the stored best. Higher is better for points, lower for times. */
export function recordBest(
  store: KeyValueStore | null,
  game: string,
  value: number,
  better: Better,
  variant = '',
): { best: number; isNew: boolean } {
  const old = readBest(store, game, variant);
  const isNew = old === null || (better === 'higher' ? value > old : value < old);
  if (isNew) {
    try {
      store?.setItem(bestKey(game, variant), String(value));
    } catch {
      /* storage full or blocked: the best still shows for this visit */
    }
  }
  return { best: isNew ? value : old, isNew };
}

/** m:ss, or h:mm:ss past an hour. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
