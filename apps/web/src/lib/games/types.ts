import type { KeyValueStore } from '@hopsira/games';
import type { GameMessages } from '@hopsira/i18n/games';
import type { GameRoom } from './room.svelte';
import type { SoundBus } from './sound';

/** What every two-player game component receives. It draws the board and sends moves;
 *  the shared host draws players, turn, timer, result and rematch around it. */
export interface VersusGameProps {
  [key: string]: unknown;
  room: GameRoom<unknown>;
  g: GameMessages;
  sound: SoundBus;
}

/** What every one-player game component receives. `blocked` is true while it must not run
 *  (the Ready alert shows or the page is hidden); `store` keeps bests on this phone. */
export interface SoloGameProps {
  [key: string]: unknown;
  g: GameMessages;
  sound: SoundBus;
  blocked: boolean;
  store: KeyValueStore | null;
}
