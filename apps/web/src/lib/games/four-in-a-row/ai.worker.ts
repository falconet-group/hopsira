// Runs the computer's search off the main thread, so the page never stutters while it thinks.
import { chooseColumn, seededRng, type AiLevel, type Seat } from '@hopsira/games';

export interface AiRequest {
  cells: (Seat | null)[];
  me: Seat;
  level: AiLevel;
  seed: number;
}

self.onmessage = (e: MessageEvent<AiRequest>) => {
  const { cells, me, level, seed } = e.data;
  self.postMessage({ col: chooseColumn(cells, me, level, seededRng(seed)) });
};
