// How the web app loads each game. Every game is its own chunk, fetched only when the guest
// opens it (spec 11 §1). Games not listed here show as "Yakında" in the library.
import type { Component } from 'svelte';
import type { AiLevel } from '@hopsira/games';
import { GAMES, type GameKey, type GameMeta } from '@hopsira/games/registry';
import type { Thinker } from './local-room.svelte';
import type { SoloGameProps, VersusGameProps } from './types';

type Loader<P extends Record<string, unknown>> = () => Promise<{ default: Component<P> }>;

export const VERSUS_LOADERS: Partial<Record<GameKey, Loader<VersusGameProps>>> = {
  'tic-tac-toe': () => import('./tic-tac-toe/TicTacToe.svelte'),
  'dots-and-boxes': () => import('./dots-and-boxes/DotsAndBoxes.svelte'),
  'four-in-a-row': () => import('./four-in-a-row/FourInARow.svelte'),
  'snake-and-ladders': () => import('./snake-and-ladders/SnakeAndLadders.svelte'),
};

/** Games with a computer opponent (runs on the phone, no network). Loaded when chosen. */
export type ComputerFactory = (level: AiLevel) => { think: Thinker; dispose: () => void };
export const COMPUTER_LOADERS: Partial<Record<GameKey, () => Promise<ComputerFactory>>> = {
  'four-in-a-row': () => import('./four-in-a-row/computer').then((m) => m.fourInARowComputer),
  'tic-tac-toe': () => import('./tic-tac-toe/computer').then((m) => m.ticTacToeComputer),
  'dots-and-boxes': () => import('./dots-and-boxes/computer').then((m) => m.dotsAndBoxesComputer),
  'snake-and-ladders': () => import('./snake-and-ladders/computer').then((m) => m.snakeAndLaddersComputer),
};
/** Games whose computer has no levels. Snake and Ladders is pure luck: the die decides every
 *  move, so an "easy" or "hard" computer would be a label with nothing behind it. */
export const COMPUTER_LEVELS: Partial<Record<GameKey, boolean>> = { 'snake-and-ladders': false };

export const SOLO_LOADERS: Partial<Record<GameKey, Loader<SoloGameProps>>> = {
  snake: () => import('./snake/Snake.svelte'),
  '2048': () => import('./2048/Game2048.svelte'),
  'memory-match': () => import('./memory-match/MemoryMatch.svelte'),
  minesweeper: () => import('./minesweeper/Minesweeper.svelte'),
};

export const isPlayable = (meta: GameMeta) =>
  meta.availability === 'playable' &&
  Boolean(meta.mode === 'versus' ? VERSUS_LOADERS[meta.key] : SOLO_LOADERS[meta.key]);

export const versusGames = GAMES.filter((g) => g.mode === 'versus');
export const soloGames = GAMES.filter((g) => g.mode === 'solo');

/** How each seat is marked in the shared player bar (symbol and colour), per game. */
export interface SeatMark {
  label: string;
  color: string;
}
export const SEAT_MARKS: Partial<Record<GameKey, [SeatMark, SeatMark]>> = {
  'tic-tac-toe': [
    { label: 'X', color: 'var(--orange)' },
    { label: 'O', color: 'var(--ink)' },
  ],
  'dots-and-boxes': [
    { label: '●', color: 'var(--orange)' },
    { label: '■', color: 'var(--ink)' },
  ],
  // Orange disc, and the white disc with its dot (drawn in navy so it shows on a white bar).
  'four-in-a-row': [
    { label: '●', color: 'var(--orange)' },
    { label: '◉', color: 'var(--ink)' },
  ],
  // The same shapes as the pieces on the board: a round orange one and a square navy one.
  'snake-and-ladders': [
    { label: '●', color: 'var(--orange)' },
    { label: '■', color: 'var(--ink)' },
  ],
};
