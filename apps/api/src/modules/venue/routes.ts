// Routes for the counter QR flow. Guests: read the branch, look an order up by number.
// Staff: the counter screen of a demo branch (new order, list, status, check-code setting).
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  CounterCreateOrderRequest,
  CounterSettingsRequest,
  CreateVenueRequest,
  SetDemoStatusRequest,
  VenueLookupRequest,
} from '@hopsira/contracts';
import type { Config } from '../../config.ts';
import type { RateLimiter } from '../../lib/rate-limit.ts';
import { isTokenShape } from '../../lib/tokens.ts';
import { tooMany } from '../demo/routes.ts';
import { DemoError, type DemoService } from '../demo/service.ts';
import type { VenueService } from './service.ts';

interface Deps {
  demo: DemoService;
  venues: VenueService;
  limiter: RateLimiter;
  config: Config;
}

/** Spec 12 §5: wrong tries per browser, all tries per address and per branch, each per minute. */
export const LOOKUP_LIMITS = { wrongPerClient: 5, perIp: 30, perBranch: 600 } as const;
const MINUTE = 60_000;

const SlugParams = z.object({ slug: z.string().regex(/^[a-z0-9-]{3,40}$/) });
const TokenParams = z.object({ token: z.string() });
const OrderParams = TokenParams.extend({ orderId: z.string().uuid() });

export async function venueRoutes(app: FastifyInstance, { demo, venues, limiter, config }: Deps) {
  const bySlug = (req: FastifyRequest) => {
    const p = SlugParams.safeParse(req.params);
    if (!p.success) throw new DemoError('not_found', 404);
    return venues.bySlug(p.data.slug);
  };
  const counter = async (req: FastifyRequest) => {
    const { token } = TokenParams.parse(req.params);
    if (!isTokenShape(token)) throw new DemoError('not_found', 404);
    return { token, venue: await venues.byStaffToken(token) };
  };

  app.post('/public/demo/venues', async (req, reply) => {
    const r = limiter.hit(`venue:${req.ip}`, config.demoOrderLimitPerHour, 3_600_000);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    const { locale, checkCode } = CreateVenueRequest.parse(req.body ?? {});
    const { venue, staffToken } = await venues.create(locale, checkCode);
    return reply.code(201).send({ slug: venue.slug, staffToken, expiresAt: venue.expiresAt.toISOString() });
  });

  app.get('/public/demo/venues/:slug', async (req, reply) => {
    const r = limiter.hit(`venue-read:${req.ip}`, 120, MINUTE);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    const venue = await bySlug(req);
    reply.header('cache-control', 'no-store');
    return { slug: venue.slug, needsCode: venue.typedNumberPolicy === 'with_code' };
  });

  app.post('/public/demo/venues/:slug/lookup', async (req, reply) => {
    const venue = await bySlug(req);
    const body = VenueLookupRequest.parse(req.body);
    const wrongKey = `lookup-wrong:${venue.id}:${body.clientKey ?? req.ip}`;
    // Five wrong tries in a minute: a short wait, also for a right number.
    const blocked = limiter.peek(wrongKey, LOOKUP_LIMITS.wrongPerClient, MINUTE);
    if (!blocked.ok) return tooMany(reply, blocked.retryAfterSeconds);
    for (const [key, limit] of [
      [`lookup-ip:${req.ip}`, LOOKUP_LIMITS.perIp],
      [`lookup-branch:${venue.id}`, LOOKUP_LIMITS.perBranch],
    ] as const) {
      const r = limiter.hit(key, limit, MINUTE);
      if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    }
    try {
      reply.header('cache-control', 'no-store');
      return await venues.lookup(venue, body.number, body.code);
    } catch (e) {
      if (e instanceof DemoError && e.code === 'not_found') limiter.hit(wrongKey, LOOKUP_LIMITS.wrongPerClient, MINUTE);
      throw e;
    }
  });

  app.get('/public/demo/counter/:token', async (req, reply) => {
    const { venue } = await counter(req);
    reply.header('cache-control', 'no-store');
    return venues.state(venue);
  });

  app.post('/public/demo/counter/:token/orders', async (req, reply) => {
    const { token, venue } = await counter(req);
    const r = limiter.hit(`counter:${token}`, 120, MINUTE);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    const { number } = CounterCreateOrderRequest.parse(req.body ?? {});
    const { row, guestToken, staffToken } = await venues.createOrder(venue, { number });
    return reply.code(201).send({ order: venues.toCounterOrder(venue, row), guestToken, staffToken });
  });

  app.post('/public/demo/counter/:token/orders/:orderId/status', async (req, reply) => {
    const { token, venue } = await counter(req);
    const r = limiter.hit(`counter:${token}`, 120, MINUTE);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    const { orderId } = OrderParams.parse(req.params);
    const body = SetDemoStatusRequest.parse(req.body);
    const row = await venues.orderOf(venue, orderId);
    return venues.toCounterOrder(venue, await demo.setStatus(row, body.status));
  });

  app.post('/public/demo/counter/:token/settings', async (req) => {
    const { venue } = await counter(req);
    const { policy } = CounterSettingsRequest.parse(req.body);
    return venues.state(await venues.setPolicy(venue, policy));
  });
}
