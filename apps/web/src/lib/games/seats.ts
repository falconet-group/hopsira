// How the two seats are named and ordered on screen, for every kind of room: online ("You" and
// "Opponent"), against the computer ("You" and "Computer"), or two people sharing this phone
// ("Player 1" and "Player 2", always in that order, because `you` changes with every turn).
import type { RoomView, Seat } from '@hopsira/games';
import type { GameMessages } from '@hopsira/i18n/games';

type Room = Pick<RoomView, 'kind' | 'you'>;

export const otherSeat = (s: Seat): Seat => (s === 0 ? 1 : 0);
export const isShared = (v: Room) => v.kind === 'local';

export function seatName(v: Room, seat: Seat, g: GameMessages): string {
  if (isShared(v)) return seat === 0 ? g.match.player1 : g.match.player2;
  if (seat === v.you) return g.match.you;
  return v.kind === 'computer' ? g.match.computer : g.match.opponent;
}

/** Left to right in the player bar: you first; on a shared phone Player 1 first. */
export const seatOrder = (v: Room): [Seat, Seat] => (isShared(v) ? [0, 1] : [v.you, otherSeat(v.you)]);

/** Did the person holding this phone make this move? On a shared phone, always. */
export const madeHere = (v: Room, seat: Seat | null) => isShared(v) || seat === v.you;
