import Fastify, { type FastifyError } from 'fastify';
import { ZodError } from 'zod';
import type { Db } from '@hopsira/db';
import type { Config } from './config.ts';
import { memoryBus, type Bus } from './lib/bus.ts';
import { RateLimiter } from './lib/rate-limit.ts';
import { demoRoutes } from './modules/demo/routes.ts';
import { DemoError, DemoService } from './modules/demo/service.ts';
import { leadRoutes } from './modules/leads/routes.ts';

/** Tokens sit in demo URLs: never let them reach the logs. */
const redactUrl = (url: string) =>
  url.replace(/\/(guest|staff)\/[^/?]+/, '/$1/[token]').replace(/\?.*$/, '');

export interface BuildOptions {
  db: Db;
  config: Config;
  bus?: Bus;
  logger?: boolean;
}

export async function buildApp({ db, config, bus = memoryBus(), logger = true }: BuildOptions) {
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
  const demo = new DemoService(db, bus, config.demoTtlMinutes, config.demoReviewUrl);

  app.setErrorHandler((err: FastifyError | Error, req, reply) => {
    if (err instanceof ZodError) {
      const fields = [...new Set(err.issues.map((i) => String(i.path[0] ?? '')))].filter(Boolean);
      return reply.code(400).send({ error: 'invalid', fields });
    }
    if (err instanceof DemoError) return reply.code(err.status).send({ error: err.code });
    const status = 'statusCode' in err && err.statusCode ? err.statusCode : 500;
    if (status >= 500) req.log.error(err);
    return reply.code(status).send({ error: status >= 500 ? 'server_error' : 'bad_request' });
  });

  await app.register(
    async (api) => {
      api.get('/health', async () => ({ ok: true }));
      await demoRoutes(api, { demo, bus, limiter, config });
      await leadRoutes(api, { db, limiter, config });
    },
    { prefix: '/api/v1' },
  );

  // Background work: scheduled Ready presses and expiry of sandbox orders.
  const due = setInterval(() => demo.runDue().catch((e) => app.log.error(e)), 1000);
  const purge = setInterval(() => demo.purgeExpired().catch((e) => app.log.error(e)), 60_000);
  app.addHook('onClose', async () => {
    clearInterval(due);
    clearInterval(purge);
    limiter.close();
  });

  return { app, demo };
}
