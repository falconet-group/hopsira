// What travels between the phone and the server for two-player games (docs/games/multiplayer-system.md).
// Requests go as HTTP POSTs; room updates arrive over Server-Sent Events as `room.state`.
import { z } from 'zod';
import { GAME_KEYS, type GameKey } from './registry.ts';
import type { Seat } from './rules/types.ts';

/** waiting: one player, looking for the second. playing: a round is on. finished: round over,
 *  rematch possible. closed: the room is over for good (left, expired, cancelled). */
export type RoomStatus = 'waiting' | 'playing' | 'finished' | 'closed';

export type EndReason =
  | 'win'
  | 'draw'
  | 'left' // a player left or stayed disconnected too long: the other wins
  | 'timeout' // a player ran out of time on their move: the other wins
  | 'order_ready' // a player's order became Ready: no winner
  | 'expired' // nobody joined in time
  | 'cancelled'; // the waiting player cancelled

/** Rooms the server runs: quick match or a private code. */
export type ServerRoomKind = 'match' | 'private';
/** Rooms that run entirely on the phone, never on the server. computer: against the computer.
 *  local: two people taking turns on one phone; `you` is then whoever's turn it is. */
export type RoomKind = ServerRoomKind | 'computer' | 'local';

export interface RoomPlayerView {
  /** An open live connection from this player's phone. */
  connected: boolean;
  /** This player's order became Ready during the round. */
  orderReady: boolean;
  /** Pressed "rematch" after the round. */
  rematch: boolean;
}

export interface RoomResult {
  winner: Seat | null;
  draw: boolean;
  reason: EndReason;
}

/** One player's view of a room. Never contains tokens, order ids or anything about the other guest. */
export interface RoomView<S = unknown> {
  roomId: string;
  game: GameKey;
  kind: RoomKind;
  /** Grows by one on every change; a phone ignores anything older than what it has. */
  seq: number;
  status: RoomStatus;
  /** The 4-digit code of a private room, shown to its creator while waiting. */
  code: string | null;
  you: Seat;
  players: [RoomPlayerView, RoomPlayerView | null];
  state: S | null;
  turn: Seat | null;
  turnEndsAt: string | null;
  /** While an order is Ready the round is paused until this time, then ends with no winner. */
  pausedUntil: string | null;
  result: RoomResult | null;
  round: number;
  /** Rounds won by seat 0 and seat 1 in this room. */
  wins: [number, number];
  /** When a waiting room gives up looking. */
  expiresAt: string | null;
  /** Server clock, so the phone can show timers without trusting its own clock. */
  now: string;
}

export const ROOM_EVENT = 'room.state';

const GameKeySchema = z.enum(GAME_KEYS);
export const MatchRequest = z.object({ game: GameKeySchema }).strict();
export const CreateRoomRequest = z.object({ game: GameKeySchema }).strict();
export const JoinRoomRequest = z.object({ code: z.string().regex(/^\d{4}$/) }).strict();
export const MoveRequest = z.object({ seq: z.number().int().min(0), move: z.unknown() }).strict();

/** A finished solo game. Scores come from the phone, so the server stores them as unverified. */
export const ScoreRequest = z
  .object({
    game: GameKeySchema,
    score: z.number().int().min(0).max(10_000_000),
    durationMs: z.number().int().min(0).max(86_400_000),
    variant: z.string().max(24).regex(/^[a-z0-9-]*$/).default(''),
  })
  .strict();
export type ScoreRequest = z.infer<typeof ScoreRequest>;

/** Error codes the game API answers with (`{ error }`). */
export type GameErrorCode =
  | 'not_found'
  | 'not_playable'
  | 'in_game'
  | 'not_your_turn'
  | 'stale'
  | 'invalid_move'
  | 'not_playing'
  | 'paused'
  | 'room_full'
  | 'solo_only'
  | 'rate_limited';
