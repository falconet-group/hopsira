// The computer opponent for Four in a Row: asks the Web Worker for a column, and falls back to
// thinking on the main thread if the phone cannot start a worker.
import { chooseColumn, type AiLevel, type FourInARowMove, type FourInARowState, type Seat } from '@hopsira/games';
import type { Thinker } from '../local-room.svelte';
import type { AiRequest } from './ai.worker';

export function fourInARowComputer(level: AiLevel): { think: Thinker; dispose: () => void } {
  let worker: Worker | null = null;
  try {
    worker = new Worker(new URL('./ai.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    worker = null;
  }

  const onMainThread = (req: AiRequest) => chooseColumn(req.cells, req.me, req.level, Math.random);

  const think: Thinker = (state, me: Seat) => {
    // A plain copy: the room's state is a reactive proxy, which a worker message cannot carry.
    const cells = Array.from((state as FourInARowState).cells);
    const req: AiRequest = { cells, me, level, seed: Math.floor(Math.random() * 2 ** 31) };
    const w = worker;
    if (!w) return Promise.resolve<FourInARowMove>({ col: onMainThread(req) });
    return new Promise<FourInARowMove>((resolve) => {
      const done = (col: number) => {
        w.removeEventListener('message', onMessage);
        w.removeEventListener('error', onError);
        resolve({ col });
      };
      const onMessage = (e: MessageEvent<{ col: number }>) => done(e.data.col);
      const onError = () => {
        worker = null; // stop using a broken worker
        done(onMainThread(req));
      };
      w.addEventListener('message', onMessage);
      w.addEventListener('error', onError);
      try {
        w.postMessage(req);
      } catch {
        onError();
      }
    });
  };

  return { think, dispose: () => worker?.terminate() };
}
