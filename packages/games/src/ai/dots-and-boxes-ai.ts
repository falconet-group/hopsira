// Computer opponent for Dots and Boxes. Pure, so it is tested here; it runs on the phone.
// Kolay draws almost anywhere and misses boxes it could take. Orta always takes a box it can
// and avoids drawing a box's third side while it has a choice; when every line gives something
// away it draws any line. Zor also, when it must give boxes away, gives the fewest; and at the
// end it leaves the last two boxes of a chain to the other player (a "double-cross") when that
// makes them open the next long chain for it.
import { boxesBeside, dotsAndBoxes, type DotsAndBoxesMove, type DotsAndBoxesState } from '../rules/dots-and-boxes.ts';
import type { Rng, Seat } from '../rules/types.ts';
import type { AiLevel } from './four-in-a-row-ai.ts';

type S = DotsAndBoxesState;
type M = DotsAndBoxesMove;

/** Chance that Kolay takes a box it could close. */
const EASY_TAKES_BOX = 0.6;
/** Chance that Kolay looks for a line that gives nothing away. */
const EASY_CAREFUL = 0.5;
/** Zor keeps control at the end only if a chain at least this long is still to come. */
const LONG_CHAIN = 3;

/** Dots and Boxes has no luck; its rules take a random source only to fit the shared shape. */
const noLuck: Rng = () => 0;
const play = (s: S, m: M, seat: Seat) => dotsAndBoxes.apply(s, m, seat, noLuck);

const drawn = (s: S, m: M) => s[m.kind][m.index] !== null;
const same = (a: M, b: M) => a.kind === b.kind && a.index === b.index;

function freeLines(s: S): M[] {
  const out: M[] = [];
  s.h.forEach((x, index) => x === null && out.push({ kind: 'h', index }));
  s.v.forEach((x, index) => x === null && out.push({ kind: 'v', index }));
  return out;
}

/** The four sides of box (r, c). */
function sides(s: S, r: number, c: number): M[] {
  const w = s.cols;
  return [
    { kind: 'h', index: r * w + c },
    { kind: 'h', index: (r + 1) * w + c },
    { kind: 'v', index: r * (w + 1) + c },
    { kind: 'v', index: r * (w + 1) + c + 1 },
  ];
}

const sideCount = (s: S, r: number, c: number) => sides(s, r, c).filter((m) => drawn(s, m)).length;
const isOpen = (s: S, r: number, c: number) => s.boxes[r * s.cols + c] === null;

/** How many boxes this line closes at once. */
const closes = (s: S, m: M) => boxesBeside(s, m).filter(([r, c]) => isOpen(s, r, c) && sideCount(s, r, c) === 3).length;
/** Does this line draw some box's third side (so the other player can take it)? */
const opens = (s: S, m: M) => boxesBeside(s, m).some(([r, c]) => isOpen(s, r, c) && sideCount(s, r, c) === 2);
const isSafe = (s: S, m: M) => closes(s, m) === 0 && !opens(s, m);

/** How many boxes the player to move takes from here by closing every box they can. */
function greedyRun(start: S): number {
  let s = start;
  const seat = s.next;
  let taken = 0;
  for (;;) {
    const m = freeLines(s).find((l) => closes(s, l) > 0);
    if (!m) return taken;
    taken += closes(s, m);
    s = play(s, m, seat);
  }
}

/** Boxes handed to the other player by drawing `m` (a line that closes nothing). */
const cost = (s: S, m: M, me: Seat) => greedyRun(play(s, m, me));

/** If the box closed by `m` is the first of exactly two boxes left in a chain, the line that
 *  instead leaves both to the other player: the far side of the second box. */
function doubleCross(s: S, m: M): M | null {
  const [a] = boxesBeside(s, m).filter(([r, c]) => isOpen(s, r, c) && sideCount(s, r, c) === 3);
  const b = boxesBeside(s, m).find(([r, c]) => !(r === a?.[0] && c === a?.[1]));
  if (!a || !b || !isOpen(s, b[0], b[1]) || sideCount(s, b[0], b[1]) !== 2) return null;
  const far = sides(s, b[0], b[1]).find((l) => !drawn(s, l) && !same(l, m));
  if (!far) return null;
  // The chain must end after the second box: at the edge, or at a box that this line does not
  // give away too.
  const beyond = boxesBeside(s, far).filter(([r, c]) => !(r === b[0] && c === b[1]));
  if (beyond.some(([r, c]) => isOpen(s, r, c) && sideCount(s, r, c) >= 2)) return null;
  return far;
}

/** Should Zor hand over the last two boxes of this chain to keep control? */
function keepControl(s: S, take: M, far: M, me: Seat): boolean {
  // Picture the board after taking both boxes: if a safe line is left, there is no need.
  const after = play(play(s, take, me), far, me);
  const rest = freeLines(after);
  if (rest.length === 0 || rest.some((l) => isSafe(after, l))) return false;
  return Math.max(...rest.map((l) => cost(after, l, me))) >= LONG_CHAIN;
}

/** The line the computer draws as `me`. The board must have a free line. */
export function chooseLine(s: S, me: Seat, level: AiLevel, rng: Rng): M {
  const free = freeLines(s);
  if (free.length === 0) throw new Error('no free line');
  const pick = (xs: M[]) => xs[Math.floor(rng() * xs.length)]!;
  const captures = free.filter((m) => closes(s, m) > 0);
  const safe = free.filter((m) => isSafe(s, m));

  if (level === 'easy') {
    if (captures.length > 0 && rng() < EASY_TAKES_BOX) return pick(captures);
    if (safe.length > 0 && rng() < EASY_CAREFUL) return pick(safe);
    return pick(free);
  }

  if (captures.length > 0) {
    if (level === 'hard') {
      // Take any box that is not the start of a last pair first; then decide on the pair.
      const plain = captures.filter((m) => closes(s, m) > 1 || doubleCross(s, m) === null);
      if (plain.length > 0) return pick(plain);
      const take = captures[0]!;
      const far = doubleCross(s, take)!;
      return keepControl(s, take, far, me) ? far : take;
    }
    return pick(captures);
  }

  if (safe.length > 0) return pick(safe);
  if (level === 'medium') return pick(free);

  // Every line gives something away: give the fewest boxes.
  const costs = free.map((m) => cost(s, m, me));
  const least = Math.min(...costs);
  return pick(free.filter((_, i) => costs[i] === least));
}
