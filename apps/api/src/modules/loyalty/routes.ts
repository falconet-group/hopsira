// Stamp card routes for the demo. The guest's card travels in an HttpOnly cookie the server sets:
// page scripts cannot read it, and it is sent only to these guest routes.
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { LoyaltySyncRequest } from '@hopsira/contracts';
import type { RateLimiter } from '../../lib/rate-limit.ts';
import { isTokenShape } from '../../lib/tokens.ts';
import { tooMany } from '../demo/routes.ts';
import { DemoError, type DemoService } from '../demo/service.ts';
import type { LoyaltyService } from './service.ts';

export const CARD_COOKIE = 'hopsira_card';
const COOKIE_PATH = '/api/v1/public/demo/guest';
/** Browsers keep a cookie 400 days at most. */
const COOKIE_MAX_DAYS = 400;

interface Deps {
  demo: DemoService;
  loyalty: LoyaltyService;
  limiter: RateLimiter;
  /** The card cookie lives as long as an unused card is kept; every visit renews both. */
  cookieDays: number;
}

const TokenParams = z.object({ token: z.string() });

export function readCardCookie(req: FastifyRequest): string | null {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === CARD_COOKIE) {
      const value = rest.join('=');
      return isTokenShape(value) ? value : null;
    }
  }
  return null;
}

function setCardCookie(req: FastifyRequest, reply: FastifyReply, token: string | null, maxAge = 0) {
  const attrs = [`${CARD_COOKIE}=${token ?? ''}`, `Path=${COOKIE_PATH}`, `Max-Age=${token ? maxAge : 0}`, 'HttpOnly', 'SameSite=Lax'];
  // Secure on https. Over plain http (a phone on the home Wi-Fi during testing) it must be left out.
  if (req.protocol === 'https') attrs.push('Secure');
  reply.header('set-cookie', attrs.join('; '));
}

export async function loyaltyRoutes(app: FastifyInstance, { demo, loyalty, limiter, cookieDays }: Deps) {
  const maxAge = Math.min(COOKIE_MAX_DAYS, Math.max(1, cookieDays)) * 86_400;
  const load = async (role: 'guest' | 'staff', req: FastifyRequest) => {
    const { token } = TokenParams.parse(req.params);
    if (!isTokenShape(token)) throw new DemoError('not_found', 404);
    if (role === 'staff') return { token, row: await demo.find(role, token) };
    // The stamp card is for verified sessions only: the order's own QR, or number + check code.
    const { row, verified } = await demo.findGuest(token);
    if (!verified) throw new DemoError('reduced', 403);
    return { token, row };
  };

  // Guest: read the card, link this order to it, and with `join` start a card on this phone.
  app.post('/public/demo/guest/:token/loyalty', async (req, reply) => {
    const { token, row } = await load('guest', req);
    const r = limiter.hit(`loyalty:${token}`, 60, 60_000);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    const { join } = LoyaltySyncRequest.parse(req.body ?? {});
    const cookie = readCardCookie(req);
    const { state, newToken, hasCard } = await loyalty.sync(row.id, cookie, join === true);
    if (newToken) setCardCookie(req, reply, newToken, maxAge);
    else if (hasCard && cookie) setCardCookie(req, reply, cookie, maxAge);
    else if (cookie) setCardCookie(req, reply, null); // the card no longer exists
    reply.header('cache-control', 'no-store');
    return state;
  });

  // Guest: delete the card from the server and from this phone.
  app.delete('/public/demo/guest/:token/loyalty', async (req, reply) => {
    const { token, row } = await load('guest', req);
    const r = limiter.hit(`loyalty:${token}`, 60, 60_000);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    const state = await loyalty.forget(row.id, readCardCookie(req));
    setCardCookie(req, reply, null);
    return state;
  });

  app.get('/public/demo/staff/:token/loyalty', async (req, reply) => {
    const { row } = await load('staff', req);
    reply.header('cache-control', 'no-store');
    return loyalty.forOrder(row.id);
  });

  // Staff: the reward was handed over.
  app.post('/public/demo/staff/:token/loyalty/redeem', async (req, reply) => {
    const { token, row } = await load('staff', req);
    const r = limiter.hit(`staff:${token}`, 60, 60_000);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    return loyalty.redeem(row.id);
  });
}
