// The game list. One entry per game; the web app adds how to load each one, the server adds
// the rules of the two-player games. Adding a game = one entry here + one folder per side.
// No imports on purpose: every page of the web app reads this list ('@hopsira/games/registry'),
// so it must not drag the validation library into the browser.

export const GAME_KEYS = [
  'snake-and-ladders',
  'four-in-a-row',
  'tic-tac-toe',
  'dots-and-boxes',
  'snake',
  '2048',
  'memory-match',
  'minesweeper',
] as const;

export type GameKey = (typeof GAME_KEYS)[number];

/** versus: two players over the network, server decides. solo: runs only on the phone. */
export type GameMode = 'versus' | 'solo';

/** playable: in the library with a Play button. planned: shown with "Yakında", cannot start. */
export type GameAvailability = 'playable' | 'planned';

export interface GameMeta {
  key: GameKey;
  mode: GameMode;
  availability: GameAvailability;
  /** Phase of the games roadmap that delivers it (docs/games/game-development-status.md). */
  phase: number;
}

export const GAMES: readonly GameMeta[] = [
  { key: 'snake-and-ladders', mode: 'versus', availability: 'playable', phase: 3 },
  { key: 'four-in-a-row', mode: 'versus', availability: 'playable', phase: 3 },
  { key: 'tic-tac-toe', mode: 'versus', availability: 'playable', phase: 2 },
  { key: 'dots-and-boxes', mode: 'versus', availability: 'playable', phase: 5 },
  { key: 'snake', mode: 'solo', availability: 'playable', phase: 3 },
  { key: '2048', mode: 'solo', availability: 'playable', phase: 4 },
  { key: 'memory-match', mode: 'solo', availability: 'playable', phase: 4 },
  { key: 'minesweeper', mode: 'solo', availability: 'playable', phase: 4 },
];

export const isGameKey = (v: unknown): v is GameKey => typeof v === 'string' && (GAME_KEYS as readonly string[]).includes(v);

export function gameMeta(key: GameKey): GameMeta {
  const meta = GAMES.find((g) => g.key === key);
  if (!meta) throw new Error(`unknown game ${key}`);
  return meta;
}
