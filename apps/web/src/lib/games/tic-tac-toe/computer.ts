// The computer opponent for Tic-Tac-Toe. The search is tiny, so it runs on the main thread.
import { chooseCell, type AiLevel, type TicTacToeMove, type TicTacToeState } from '@hopsira/games';
import type { ComputerFactory } from '../registry';

export const ticTacToeComputer: ComputerFactory = (level: AiLevel) => ({
  think: async (state, me) => {
    // A plain copy: the room's state is a reactive proxy.
    const cells = Array.from((state as TicTacToeState).cells);
    return { cell: chooseCell(cells, me, level, Math.random) } satisfies TicTacToeMove;
  },
  dispose: () => {},
});
