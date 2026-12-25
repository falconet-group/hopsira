import Fastify, { type FastifyError } from 'fastify';
import { ZodError } from 'zod';
import type { Db } from '@hopsira/db';
import type { Config } from './config.ts';
import { memoryBus, type Bus } from './lib/bus.ts';
import { outboxMailer, smtpMailer, type Mailer } from './lib/mailer.ts';
import { RateLimiter } from './lib/rate-limit.ts';
import { adminRoutes } from './modules/cashier/admin-routes.ts';
import { MonthlyReports } from './modules/cashier/report.ts';
import { cashierRoutes } from './modules/cashier/routes.ts';
import { CashierService } from './modules/cashier/service.ts';
import { DayStats } from './modules/cashier/stats.ts';
import { demoRoutes } from './modules/demo/routes.ts';
import { DEMO_VENUE, DemoError, DemoService, orderChannel } from './modules/demo/service.ts';
import { GameError, RoomEngine, type EngineOptions } from './modules/games/engine.ts';
import { demoGuestResolver, type GuestResolver } from './modules/games/identity.ts';
import { GameResults } from './modules/games/results.ts';
import { gameRoutes } from './modules/games/routes.ts';
import { leadRoutes } from './modules/leads/routes.ts';
import { loyaltyRoutes } from './modules/loyalty/routes.ts';
import { LoyaltyError, LoyaltyService } from './modules/loyalty/service.ts';
import { venueRoutes } from './modules/venue/routes.ts';
import { VenueService } from './modules/venue/service.ts';

/** Tokens sit in demo URLs: never let them reach the logs. */
const redactUrl = (url: string) =>
  url.replace(/\/(guest|staff|counter)\/[^/?]+/, '/$1/[token]').replace(/\?.*$/, '');

export interface BuildOptions {
  db: Db;
  config: Config;
  bus?: Bus;
  logger?: boolean;
  /** Shorter timers and a fake clock for tests. */
  games?: EngineOptions;
  /** Tests replace the demo resolver to simulate guests at different branches. */
  resolver?: GuestResolver;
  /** Tests move the clock that decides the business day. */
  now?: () => number;
  /** Tests read the monthly report from a mailer that keeps messages in memory. */
  mailer?: Mailer;
}

export async function buildApp({ db, config, bus = memoryBus(), logger = true, games: gameOpts, resolver: resolverOpt, now, mailer: mailerOpt }: BuildOptions) {
  const app = Fastify({
    // The web server on this machine is the only proxy we trust for X-Forwarded-For.
    trustProxy: ['127.0.0.1', '::1'],
    bodyLimit: 16 * 1024,
    logger: logger
      ? {
          level: config.logLevel,
          serializers: {
            // No IP addresses or tokens in logs (spec 12 §5).
            req: (req: { method: string; url: string }) => ({
              method: req.method,
              url: redactUrl(req.url),
            }),
          },
        }
      : false,
  });
  const limiter = new RateLimiter();
  const loyalty = new LoyaltyService(
    db,
    bus,
    {
      restaurantId: DEMO_VENUE.restaurantId,
      stampsRequired: config.demoLoyaltyStamps,
      rewardText: config.demoLoyaltyReward ? { default: config.demoLoyaltyReward } : null,
    },
    config.loyaltyInactiveDays,
    orderChannel,
  );
  const stats = new DayStats(db);
  const demo = new DemoService(db, bus, config.demoTtlMinutes, config.demoReviewUrl, async (tx, id, status) => {
    await loyalty.onOrderStatus(tx, id, status);
    await stats.onOrderStatus(tx, id, status);
  });
  const venues = new VenueService(db, config.demoVenueTtlHours, now, stats, bus);
  const cashier = new CashierService(db, venues, stats);
  const mailer = mailerOpt ?? (config.smtp ? smtpMailer({ ...config.smtp, from: config.mailFrom }) : outboxMailer(config.outboxDir, config.mailFrom));
  const reports = new MonthlyReports(db, stats, mailer, config.reportCopyTo, now);
  const resolver = resolverOpt ?? demoGuestResolver(demo, bus);
  const results = new GameResults(db);
  const engine = new RoomEngine(
    bus,
    (id, onReady) => resolver.watchReady(id, onReady),
    (record) => void results.saveMatch(record).catch((e) => app.log.error(e)),
    gameOpts,
  );

  app.setErrorHandler((err: FastifyError | Error, req, reply) => {
    if (err instanceof ZodError) {
      const fields = [...new Set(err.issues.map((i) => String(i.path[0] ?? '')))].filter(Boolean);
      return reply.code(400).send({ error: 'invalid', fields });
    }
    if (err instanceof DemoError || err instanceof LoyaltyError) return reply.code(err.status).send({ error: err.code });
    if (err instanceof GameError) {
      if (typeof err.extra.retryAfter === 'number') reply.header('retry-after', String(err.extra.retryAfter));
      return reply.code(err.status).send({ error: err.code, ...err.extra });
    }
    const status = 'statusCode' in err && err.statusCode ? err.statusCode : 500;
    if (status >= 500) req.log.error(err);
    return reply.code(status).send({ error: status >= 500 ? 'server_error' : 'bad_request' });
  });

  await app.register(
    async (api) => {
      api.get('/health', async () => ({ ok: true }));
      await demoRoutes(api, { demo, bus, limiter, config });
      await leadRoutes(api, { db, limiter, config });
      await gameRoutes(api, { engine, resolver, results, limiter, bus });
      await loyaltyRoutes(api, { demo, loyalty, limiter, cookieDays: config.loyaltyInactiveDays });
      await venueRoutes(api, { demo, venues, limiter, config });
      await cashierRoutes(api, { demo, venues, cashier, stats, reports, bus, limiter, now: now ?? Date.now });
      await adminRoutes(api, { venues, cashier, reports, limiter, adminKey: config.adminKey });
    },
    { prefix: '/api/v1' },
  );

  // Background work: scheduled Ready presses and expiry of sandbox orders.
  const due = setInterval(() => demo.runDue().catch((e) => app.log.error(e)), 1000);
  const purge = setInterval(
    () => void demo.purgeExpired().then(() => venues.purgeExpired()).catch((e) => app.log.error(e)),
    60_000,
  );
  // Game timers (turns, disconnects, the Ready pause) and the 30-day clean-up of results.
  const rooms = setInterval(() => engine.tick(), 1000);
  const gamePurge = setInterval(() => results.purgeOld().catch((e) => app.log.error(e)), 3_600_000);
  const cardPurge = setInterval(() => loyalty.purgeInactive().catch((e) => app.log.error(e)), 3_600_000);
  // Monthly reports: looked at shortly after start and then every hour; each month is sent once.
  const monthly = () =>
    void reports
      .runDue()
      .then((ran) => {
        for (const r of ran) app.log.info(r, 'monthly report');
        return cashier.purgeDevices();
      })
      .catch((e) => app.log.error(e));
  const reportStart = setTimeout(monthly, 30_000);
  const reportTimer = setInterval(monthly, 3_600_000);
  reportStart.unref();
  app.addHook('onClose', async () => {
    clearTimeout(reportStart);
    clearInterval(reportTimer);
    clearInterval(cardPurge);
    clearInterval(due);
    clearInterval(purge);
    clearInterval(rooms);
    clearInterval(gamePurge);
    limiter.close();
  });

  return { app, demo, loyalty, venues, cashier, reports, stats, games: { engine, results } };
}
