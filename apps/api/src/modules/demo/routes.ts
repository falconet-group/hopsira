// Public demo routes (spec 06 §2.6): create a sandbox order, follow it as the guest,
// press Ready as staff, and stream changes over SSE with replay (spec 04 §5.1).
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { Locale, SetDemoStatusRequest, type OrderEvent } from '@hopsira/contracts';
import { lanAddress, type Config } from '../../config.ts';
import type { Bus } from '../../lib/bus.ts';
import type { RateLimiter } from '../../lib/rate-limit.ts';
import { openSse } from '../../lib/sse.ts';
import { isTokenShape } from '../../lib/tokens.ts';
import { DemoError, orderChannel, type DemoService } from './service.ts';

type Role = 'guest' | 'staff';

interface Deps {
  demo: DemoService;
  bus: Bus;
  limiter: RateLimiter;
  config: Config;
}

const TokenParams = z.object({ token: z.string() });
const CreateBody = z.object({ locale: Locale.default('tr') }).default({});

export function tooMany(reply: FastifyReply, retryAfterSeconds: number) {
  return reply
    .code(429)
    .header('retry-after', String(retryAfterSeconds))
    .send({ error: 'rate_limited' });
}

export async function demoRoutes(app: FastifyInstance, { demo, bus, limiter, config }: Deps) {
  const load = async (role: Role, req: FastifyRequest) => {
    const { token } = TokenParams.parse(req.params);
    if (!isTokenShape(token)) throw new DemoError('not_found', 404);
    return { token, row: await demo.find(role, token) };
  };

  app.post('/public/demo/orders', async (req, reply) => {
    const r = limiter.hit(`demo:${req.ip}`, config.demoOrderLimitPerHour, 3_600_000);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    const { locale } = CreateBody.parse(req.body ?? {});
    const { row, guestToken, staffToken } = await demo.create(locale);
    return reply.code(201).send({
      orderId: row.id,
      number: row.number,
      guestToken,
      staffToken,
      expiresAt: row.expiresAt.toISOString(),
    });
  });

  app.get('/public/demo/config', async () => {
    if (config.demoPublicOrigin) return { publicOrigin: config.demoPublicOrigin };
    const ip = config.lanHint ? lanAddress() : null;
    return { publicOrigin: ip ? `http://${ip}:${config.webPort}` : null };
  });

  for (const role of ['guest', 'staff'] as const) {
    app.get(`/public/demo/${role}/:token`, async (req, reply) => {
      reply.header('cache-control', 'no-store');
      if (role === 'guest') {
        // One lookup answers both "which order" and "is this a number-only session": this is the
        // call every waiting phone repeats when it reconnects or falls back to polling.
        const { token } = TokenParams.parse(req.params);
        if (!isTokenShape(token)) throw new DemoError('not_found', 404);
        const { row, verified } = await demo.findGuest(token);
        const state = demo.toState(row);
        return verified ? state : { ...state, reduced: true };
      }
      const { row } = await load(role, req);
      return demo.toState(row, true);
    });

    app.get(`/public/demo/${role}/:token/stream`, async (req, reply) => {
      const { token, row } = await load(role, req);
      const r = limiter.hit(`sse:${token}`, 20, 60_000);
      if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
      await stream(role, row.id, req, reply);
    });
  }

  async function stream(role: Role, orderId: string, req: FastifyRequest, reply: FastifyReply) {
    const q = z.object({ after: z.coerce.number().int().min(0).optional() }).parse(req.query);
    const header = Number.parseInt(String(req.headers['last-event-id'] ?? ''), 10);
    let lastSent = Number.isFinite(header) ? header : (q.after ?? 0);

    const sse = openSse(req, reply);
    // Subscribe before replaying so nothing slips between the replay query and live events.
    const queued: OrderEvent[] = [];
    let replaying = true;
    const deliver = (ev: OrderEvent) => {
      if (ev.seq <= lastSent) return;
      lastSent = ev.seq;
      sse.send(ev.type, ev.state, ev.seq);
    };
    const unsubscribe = bus.subscribe(orderChannel(orderId), (msg) => {
      if (msg && typeof msg === 'object' && 'presence' in msg) {
        if (role === 'staff') sse.send('presence', msg);
        return;
      }
      // Stamp card changed: the page fetches it again. Not replayed; pages also fetch on reconnect.
      if (msg && typeof msg === 'object' && 'loyalty' in msg) return sse.send('loyalty', {});
      const ev = msg as OrderEvent;
      if (replaying) queued.push(ev);
      else deliver(ev);
    });
    sse.onClose(unsubscribe);
    if (role === 'guest') {
      demo.guestJoined(orderId);
      sse.onClose(() => demo.guestLeft(orderId));
    }
    for (const ev of await demo.eventsAfter(orderId, lastSent)) deliver(ev);
    replaying = false;
    for (const ev of queued.splice(0)) deliver(ev);
    sse.send('ready-to-stream', { seq: lastSent });
  }

  app.post('/public/demo/staff/:token/status', async (req, reply) => {
    const { token, row } = await load('staff', req);
    const r = limiter.hit(`staff:${token}`, 60, 60_000);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    const body = SetDemoStatusRequest.parse(req.body);
    const updated = await demo.setStatus(row, body.status, body.delaySeconds ?? 0);
    return demo.toState(updated, true);
  });

  app.post('/public/demo/guest/:token/ack', async (req, reply) => {
    const { token, row } = await load('guest', req);
    // A number-only session may watch but not answer for the guest (spec 12 §5).
    if (!(await demo.findGuest(token)).verified) throw new DemoError('reduced', 403);
    const r = limiter.hit(`ack:${token}`, 20, 60_000);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    return demo.toState(await demo.acknowledge(row));
  });
}
