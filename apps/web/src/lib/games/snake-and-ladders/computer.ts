// The computer opponent for Snake and Ladders. There is nothing to choose: the room rolls the
// die. It only waits until the guest's own piece has finished moving, so both moves are seen.
import type { SnakeAndLaddersMove, SnakeAndLaddersState } from '@hopsira/games';
import type { ComputerFactory } from '../registry';

/** Roughly how long the board takes to show a roll: the die, each square, a ladder or snake. */
function showTime(state: SnakeAndLaddersState): number {
  const r = state.last;
  if (!r) return 0;
  return 420 + (r.landed - r.from) * 150 + (r.via ? 700 : 0);
}

export const snakeAndLaddersComputer: ComputerFactory = () => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    think: (state) =>
      new Promise((resolve) => {
        timer = setTimeout(() => resolve({ roll: true } satisfies SnakeAndLaddersMove), showTime(state as SnakeAndLaddersState) + 300);
      }),
    dispose: () => clearTimeout(timer),
  };
};
