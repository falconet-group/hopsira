// Stores finished rounds and solo scores for history and future leaderboards. Pseudonymous refs
// only; both tables are cleared after 30 days (spec 05 §5).
import { lt } from 'drizzle-orm';
import type { ScoreRequest } from '@hopsira/games';
import { gameMatch, gameScore, type Db } from '@hopsira/db';
import type { MatchRecord } from './engine.ts';
import type { GuestIdentity } from './identity.ts';

export const GAME_DATA_RETENTION_DAYS = 30;

export class GameResults {
  constructor(private db: Db) {}

  async saveMatch(r: MatchRecord) {
    await this.db.insert(gameMatch).values({
      roomId: r.roomId,
      gameKey: r.game,
      kind: r.kind,
      restaurantId: r.restaurantId,
      branchId: r.branchId,
      player0Ref: r.playerRefs[0],
      player1Ref: r.playerRefs[1],
      winner: r.winner,
      reason: r.reason,
      round: r.round,
      moves: r.moves,
      startedAt: r.startedAt,
      endedAt: r.endedAt,
    });
  }

  async saveScore(id: GuestIdentity, s: ScoreRequest) {
    await this.db.insert(gameScore).values({
      gameKey: s.game,
      variant: s.variant,
      restaurantId: id.restaurantId,
      branchId: id.branchId,
      playerRef: id.playerId,
      score: s.score,
      durationMs: s.durationMs,
    });
  }

  async purgeOld(now = Date.now()) {
    const cutoff = new Date(now - GAME_DATA_RETENTION_DAYS * 86_400_000);
    await this.db.delete(gameMatch).where(lt(gameMatch.endedAt, cutoff));
    await this.db.delete(gameScore).where(lt(gameScore.createdAt, cutoff));
  }
}
