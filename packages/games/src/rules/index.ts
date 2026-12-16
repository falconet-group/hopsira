import type { GameKey } from '../registry.ts';
import { dotsAndBoxes } from './dots-and-boxes.ts';
import { fourInARow } from './four-in-a-row.ts';
import { snakeAndLadders } from './snake-and-ladders.ts';
import { ticTacToe } from './tic-tac-toe.ts';
import type { AnyTurnRules } from './types.ts';

export * from './types.ts';
export * from './tic-tac-toe.ts';
export * from './dots-and-boxes.ts';
export * from './four-in-a-row.ts';
export * from './snake-and-ladders.ts';

/** Rules of every two-player game that can be played. The server refuses rooms for any other key. */
export const VERSUS_RULES: Partial<Record<GameKey, AnyTurnRules>> = {
  'tic-tac-toe': ticTacToe,
  'dots-and-boxes': dotsAndBoxes,
  'four-in-a-row': fourInARow,
  'snake-and-ladders': snakeAndLadders,
};

export const rulesFor = (key: GameKey): AnyTurnRules | undefined => VERSUS_RULES[key];
