// Cashier panel routes (docs/cashier-panel.md). Sign-in with the cafe PIN sets an HttpOnly device
// cookie scoped to this cafe's API path; every other route needs it. One cafe never sees another's
// orders: every order is loaded through its venue.
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  CashierCreateOrderRequest,
  CashierEtaRequest,
  CashierLoginRequest,
  ETA_MAX_MINUTES,
  SetDemoStatusRequest,
  type HistoryResponse,
  type MonthReport,
} from '@hopsira/contracts';
import { businessDayOf, isMonth, monthOf } from '../../lib/business-day.ts';
import type { Bus } from '../../lib/bus.ts';
import type { RateLimiter } from '../../lib/rate-limit.ts';
import { openSse } from '../../lib/sse.ts';
import { isTokenShape } from '../../lib/tokens.ts';
import { tooMany } from '../demo/routes.ts';
import { DemoError, venueChannel, type DemoService } from '../demo/service.ts';
import type { VenueRow, VenueService } from '../venue/service.ts';
import { reportCsv, type MonthlyReports } from './report.ts';
import { DEVICE_DAYS, type CashierService } from './service.ts';
import { toDayTotal, type DayStats } from './stats.ts';

interface Deps {
  demo: DemoService;
  venues: VenueService;
  cashier: CashierService;
  stats: DayStats;
  reports: MonthlyReports;
  bus: Bus;
  limiter: RateLimiter;
  now: () => number;
}

const COOKIE = 'hs_kasa';
const MINUTE = 60_000;
/** Wrong PINs: 5 per address in 15 minutes, 30 per cafe in an hour. */
export const PIN_LIMITS = { perIp: 5, perIpWindow: 15 * MINUTE, perCafe: 30, perCafeWindow: 60 * MINUTE } as const;

const SlugParams = z.object({ slug: z.string().regex(/^[a-z0-9-]{3,40}$/) });
const OrderParams = SlugParams.extend({ orderId: z.string().uuid() });
const cookiePath = (slug: string) => `/api/v1/cashier/${slug}`;

function readCookie(req: FastifyRequest): string | null {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === COOKIE) {
      const value = rest.join('=');
      return isTokenShape(value) ? value : null;
    }
  }
  return null;
}

function setCookie(req: FastifyRequest, reply: FastifyReply, slug: string, token: string | null) {
  const attrs = [`${COOKIE}=${token ?? ''}`, `Path=${cookiePath(slug)}`, `Max-Age=${token ? DEVICE_DAYS * 86_400 : 0}`, 'HttpOnly', 'SameSite=Strict'];
  if (req.protocol === 'https') attrs.push('Secure');
  reply.header('set-cookie', attrs.join('; '));
}

export async function cashierRoutes(app: FastifyInstance, { demo, venues, cashier, stats, reports, bus, limiter, now }: Deps) {
  const cafe = async (req: FastifyRequest): Promise<VenueRow> => {
    const p = SlugParams.safeParse(req.params);
    if (!p.success) throw new DemoError('not_found', 404);
    return cashier.bySlug(p.data.slug);
  };
  /** The cafe, for a signed-in device only. */
  const signedIn = async (req: FastifyRequest, reply: FastifyReply): Promise<VenueRow> => {
    const venue = await cafe(req);
    if (!(await cashier.isSignedIn(venue, readCookie(req)))) throw new DemoError('unauthorized', 401);
    reply.header('cache-control', 'no-store');
    return venue;
  };
  const order = async (req: FastifyRequest, venue: VenueRow) => venues.orderOf(venue, OrderParams.parse(req.params).orderId);
  const acting = (req: FastifyRequest, reply: FastifyReply, venue: VenueRow) => {
    const r = limiter.hit(`cashier:${venue.id}:${req.ip}`, 240, MINUTE);
    if (!r.ok) tooMany(reply, r.retryAfterSeconds);
    return r.ok;
  };

  /** What the sign-in page may know before the PIN: the cafe's name, and whether this device is in. */
  app.get('/cashier/:slug', async (req, reply) => {
    const r = limiter.hit(`cashier-read:${req.ip}`, 120, MINUTE);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    const venue = await cafe(req);
    reply.header('cache-control', 'no-store');
    return { slug: venue.slug, name: venue.name ?? venue.slug, signedIn: await cashier.isSignedIn(venue, readCookie(req)) };
  });

  app.post('/cashier/:slug/session', async (req, reply) => {
    const venue = await cafe(req);
    const ipKey = `pin-ip:${venue.id}:${req.ip}`;
    const cafeKey = `pin-cafe:${venue.id}`;
    for (const [key, limit, window] of [
      [ipKey, PIN_LIMITS.perIp, PIN_LIMITS.perIpWindow],
      [cafeKey, PIN_LIMITS.perCafe, PIN_LIMITS.perCafeWindow],
    ] as const) {
      const blocked = limiter.peek(key, limit, window);
      if (!blocked.ok) return tooMany(reply, blocked.retryAfterSeconds);
    }
    const body = CashierLoginRequest.safeParse(req.body);
    const token = body.success ? await cashier.signIn(venue, body.data.pin) : null;
    if (!token) {
      limiter.hit(ipKey, PIN_LIMITS.perIp, PIN_LIMITS.perIpWindow);
      limiter.hit(cafeKey, PIN_LIMITS.perCafe, PIN_LIMITS.perCafeWindow);
      throw new DemoError('unauthorized', 401);
    }
    setCookie(req, reply, venue.slug, token);
    return { ok: true };
  });

  app.delete('/cashier/:slug/session', async (req, reply) => {
    const venue = await cafe(req);
    const token = readCookie(req);
    if (token) await cashier.signOut(token);
    setCookie(req, reply, venue.slug, null);
    return { ok: true };
  });

  app.get('/cashier/:slug/state', async (req, reply) => cashier.panelState(await signedIn(req, reply)));

  /** Live updates: one small event whenever anything about this cafe's orders changes; the panel
   *  then fetches the state. A dropped stream costs nothing: the panel also fetches on reconnect. */
  app.get('/cashier/:slug/stream', async (req, reply) => {
    const venue = await signedIn(req, reply);
    const r = limiter.hit(`cashier-sse:${venue.id}:${req.ip}`, 60, MINUTE);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    const sse = openSse(req, reply);
    sse.onClose(bus.subscribe(venueChannel(venue.id), () => sse.send('panel', { t: Date.now() })));
    sse.send('ready-to-stream', { t: Date.now() });
  });

  app.post('/cashier/:slug/orders', async (req, reply) => {
    const venue = await signedIn(req, reply);
    if (!acting(req, reply, venue)) return;
    const body = CashierCreateOrderRequest.parse(req.body ?? {});
    const { row, guestToken } = await venues.createOrder(venue, {
      number: body.number,
      note: body.note,
      etaSeconds: body.etaMinutes ? body.etaMinutes * 60 : undefined,
    });
    return reply.code(201).send({ order: venues.toCounterOrder(venue, row), guestToken });
  });

  app.post('/cashier/:slug/orders/:orderId/eta', async (req, reply) => {
    const venue = await signedIn(req, reply);
    if (!acting(req, reply, venue)) return;
    const body = CashierEtaRequest.parse(req.body);
    const row = await order(req, venue);
    const current = row.createdAt.getTime() + row.etaSeconds * 1000;
    // "+5 dk" on a time that has already passed counts from now, so the guest always gains 5 minutes.
    const target = 'addMinutes' in body ? Math.max(current, Date.now()) + body.addMinutes * MINUTE : Date.now() + body.minutesFromNow * MINUTE;
    const etaAt = new Date(Math.min(target, Date.now() + ETA_MAX_MINUTES * MINUTE));
    return venues.toCounterOrder(venue, await demo.setEta(row, etaAt));
  });

  app.post('/cashier/:slug/orders/:orderId/status', async (req, reply) => {
    const venue = await signedIn(req, reply);
    if (!acting(req, reply, venue)) return;
    const body = SetDemoStatusRequest.parse(req.body);
    return venues.toCounterOrder(venue, await demo.setStatus(await order(req, venue), body.status));
  });

  /** "Tekrar çal": the order is Ready and the guest has not come. */
  app.post('/cashier/:slug/orders/:orderId/ring', async (req, reply) => {
    const venue = await signedIn(req, reply);
    if (!acting(req, reply, venue)) return;
    return venues.toCounterOrder(venue, await demo.ringAgain(await order(req, venue)));
  });

  /** Saved daily totals (newest first) and the monthly reports generated so far. */
  app.get('/cashier/:slug/history', async (req, reply): Promise<HistoryResponse> => {
    const venue = await signedIn(req, reply);
    const { days } = z.object({ days: z.coerce.number().int().min(1).max(400).default(60) }).parse(req.query);
    const to = venues.today(venue);
    const from = businessDayOf(now() - days * 86_400_000, venue.timezone, venue.dayCutoffMinutes);
    const rows = await stats.range(venue.id, from, to);
    return {
      days: rows.reverse().map((r) => toDayTotal(r.businessDay, r)),
      reports: (await reports.list(venue.id)).map((r) => ({
        month: r.month,
        totalOrders: (r.data as MonthReport).totalOrders,
        sentAt: r.sentAt ? r.sentAt.toISOString() : null,
        sentTo: r.sentTo,
      })),
    };
  });

  /** A month's report, built now from the saved totals: also works for the month in progress. */
  app.get('/cashier/:slug/reports/:month', async (req, reply) => {
    const venue = await signedIn(req, reply);
    const { month } = z.object({ month: z.string() }).parse(req.params);
    const [m, ext] = month.split('.');
    if (!m || !isMonth(m) || m > monthOf(venues.today(venue))) throw new DemoError('not_found', 404);
    const report = await reports.build(venue, m);
    if (ext !== 'csv') return report;
    return reply
      .header('content-type', 'text/csv; charset=utf-8')
      .header('content-disposition', `attachment; filename="hopsira-${venue.slug}-${m}.csv"`)
      .send(reportCsv(report));
  });
}
