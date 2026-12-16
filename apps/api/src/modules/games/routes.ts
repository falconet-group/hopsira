// Game API for guests (docs/games/multiplayer-system.md §4). Every route starts from the guest's
// order token; the server works out player, restaurant and branch from it.
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  CreateRoomRequest,
  gameMeta,
  JoinRoomRequest,
  MatchRequest,
  MoveRequest,
  ROOM_EVENT,
  ScoreRequest,
} from '@hopsira/games';
import type { Bus } from '../../lib/bus.ts';
import type { RateLimiter } from '../../lib/rate-limit.ts';
import { openSse } from '../../lib/sse.ts';
import { isTokenShape } from '../../lib/tokens.ts';
import { GameError, roomChannel, type RoomEngine } from './engine.ts';
import type { GuestIdentity, GuestResolver } from './identity.ts';
import type { GameResults } from './results.ts';

interface Deps {
  engine: RoomEngine;
  resolver: GuestResolver;
  results: GameResults;
  limiter: RateLimiter;
  bus: Bus;
}

const Params = z.object({ token: z.string(), roomId: z.string().regex(/^[A-Za-z0-9_-]{22}$/).optional() });

export async function gameRoutes(app: FastifyInstance, { engine, resolver, results, limiter, bus }: Deps) {
  const P = '/public/games/guest/:token';

  async function who(req: FastifyRequest): Promise<{ id: GuestIdentity; roomId: string }> {
    const parsed = Params.safeParse(req.params);
    if (!parsed.success || !isTokenShape(parsed.data.token)) throw new GameError('not_found', 404);
    const id = await resolver.resolve(parsed.data.token);
    if (!id) throw new GameError('not_found', 404);
    return { id, roomId: parsed.data.roomId ?? '' };
  }

  const limit = (key: string, max: number, windowMs: number) => {
    const r = limiter.hit(key, max, windowMs);
    if (!r.ok) throw new GameError('rate_limited', 429, { retryAfter: r.retryAfterSeconds });
  };

  app.post(`${P}/match`, async (req) => {
    const { id } = await who(req);
    limit(`games-lobby:${id.playerId}`, 20, 60_000);
    return engine.match(id, MatchRequest.parse(req.body).game);
  });

  app.post(`${P}/rooms`, async (req) => {
    const { id } = await who(req);
    limit(`games-lobby:${id.playerId}`, 20, 60_000);
    return engine.createPrivate(id, CreateRoomRequest.parse(req.body).game);
  });

  app.post(`${P}/rooms/join`, async (req) => {
    const { id } = await who(req);
    // Ten tries a minute makes guessing a 4-digit code pointless.
    limit(`games-code:${id.playerId}`, 10, 60_000);
    return engine.joinByCode(id, JoinRoomRequest.parse(req.body).code);
  });

  app.get(`${P}/rooms/:roomId`, async (req, reply) => {
    const { id, roomId } = await who(req);
    const view = engine.viewFor(roomId, id);
    if (!view) throw new GameError('not_found', 404);
    reply.header('cache-control', 'no-store');
    return view;
  });

  app.get(`${P}/rooms/:roomId/stream`, async (req, reply) => {
    const { id, roomId } = await who(req);
    if (!engine.viewFor(roomId, id)) throw new GameError('not_found', 404);
    limit(`games-sse:${id.playerId}`, 30, 60_000);
    const q = z.object({ after: z.coerce.number().int().min(0).optional() }).parse(req.query);
    const header = Number.parseInt(String(req.headers['last-event-id'] ?? ''), 10);
    let last = Number.isFinite(header) ? header : (q.after ?? 0);

    const sse = openSse(req, reply);
    // Every message is the whole room as this player sees it, so catching up is one message.
    const push = () => {
      const view = engine.viewFor(roomId, id);
      if (!view || view.seq <= last) return;
      last = view.seq;
      sse.send(ROOM_EVENT, view, view.seq);
    };
    sse.onClose(bus.subscribe(roomChannel(roomId), push));
    engine.connected(roomId, id, 1);
    sse.onClose(() => engine.connected(roomId, id, -1));
    push();
    sse.send('ready-to-stream', { seq: last });
  });

  app.post(`${P}/rooms/:roomId/moves`, async (req) => {
    const { id, roomId } = await who(req);
    limit(`games-move:${id.playerId}`, 30, 10_000);
    const body = MoveRequest.parse(req.body);
    return engine.move(roomId, id, body.seq, body.move);
  });

  app.post(`${P}/rooms/:roomId/rematch`, async (req) => {
    const { id, roomId } = await who(req);
    limit(`games-lobby:${id.playerId}`, 20, 60_000);
    return engine.rematch(roomId, id);
  });

  app.post(`${P}/rooms/:roomId/leave`, async (req) => {
    const { id, roomId } = await who(req);
    engine.leave(roomId, id);
    return { ok: true };
  });

  app.post(`${P}/scores`, async (req, reply) => {
    const { id } = await who(req);
    limit(`games-score:${id.playerId}`, 30, 3_600_000);
    const body = ScoreRequest.parse(req.body);
    if (gameMeta(body.game).mode !== 'solo') throw new GameError('solo_only', 400);
    await results.saveScore(id, body);
    return reply.code(201).send({ ok: true });
  });
}
