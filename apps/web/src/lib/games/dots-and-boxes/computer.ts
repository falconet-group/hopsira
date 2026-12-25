// The computer opponent for Dots and Boxes. A few milliseconds of work, so it runs on the main thread.
import { chooseLine, type AiLevel, type DotsAndBoxesState } from '@hopsira/games';
import type { ComputerFactory } from '../registry';

export const dotsAndBoxesComputer: ComputerFactory = (level: AiLevel) => ({
  think: async (state, me) => {
    // A plain copy: the room's state is a reactive proxy, and the search copies it many times.
    const plain = JSON.parse(JSON.stringify(state)) as DotsAndBoxesState;
    return chooseLine(plain, me, level, Math.random);
  },
  dispose: () => {},
});
