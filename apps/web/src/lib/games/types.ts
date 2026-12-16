import type { GameMessages } from '@hopsira/i18n/games';
import type { RoomClient } from './room.svelte';
import type { SoundBus } from './sound';

/** What every two-player game component receives. It draws the board and sends moves;
 *  the shared host draws players, turn, timer, result and rematch around it. */
export interface VersusGameProps {
  [key: string]: unknown;
  room: RoomClient<unknown>;
  g: GameMessages;
  sound: SoundBus;
}
