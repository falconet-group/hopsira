// How the web app loads each game. Every game is its own chunk, fetched only when the guest
// opens it (spec 11 §1). Games not listed here show as "Yakında" in the library.
import type { Component } from 'svelte';
import { GAMES, type GameKey, type GameMeta } from '@hopsira/games';
import type { VersusGameProps } from './types';

type Loader<P extends Record<string, unknown>> = () => Promise<{ default: Component<P> }>;

export const VERSUS_LOADERS: Partial<Record<GameKey, Loader<VersusGameProps>>> = {
  'tic-tac-toe': () => import('./tic-tac-toe/TicTacToe.svelte'),
  'dots-and-boxes': () => import('./dots-and-boxes/DotsAndBoxes.svelte'),
};

export const SOLO_LOADERS: Partial<Record<GameKey, Loader<Record<string, unknown>>>> = {};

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
};
