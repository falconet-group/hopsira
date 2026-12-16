import type { GameKey } from '../registry.ts';
import { ticTacToe } from './tic-tac-toe.ts';
import type { AnyTurnRules } from './types.ts';

export * from './types.ts';
export * from './tic-tac-toe.ts';

/** Rules of every two-player game that can be played. The server refuses rooms for any other key. */
export const VERSUS_RULES: Partial<Record<GameKey, AnyTurnRules>> = {
  'tic-tac-toe': ticTacToe,
};

export const rulesFor = (key: GameKey): AnyTurnRules | undefined => VERSUS_RULES[key];
