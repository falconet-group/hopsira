// Demo-request form (spec 06 §2.6). Stores the consent time and the notice version shown.
import type { FastifyInstance } from 'fastify';
import { LeadRequest } from '@hopsira/contracts';
import { lead, type Db } from '@hopsira/db';
import type { Config } from '../../config.ts';
import type { RateLimiter } from '../../lib/rate-limit.ts';
import { tooMany } from '../demo/routes.ts';

export async function leadRoutes(
  app: FastifyInstance,
  { db, limiter, config }: { db: Db; limiter: RateLimiter; config: Config },
) {
  app.post('/public/leads', async (req, reply) => {
    const r = limiter.hit(`lead:${req.ip}`, config.leadLimitPerHour, 3_600_000);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    const body = LeadRequest.parse(req.body);
    // Honeypot filled: answer like a success so bots learn nothing, store nothing.
    if (body.website) return reply.code(201).send({ ok: true });
    const [row] = await db
      .insert(lead)
      .values({
        name: body.name,
        venueName: body.venueName,
        phone: body.phone || null,
        email: body.email || null,
        city: body.city,
        message: body.message || null,
        consentAt: new Date(),
        consentTextVersion: body.consentTextVersion,
        locale: body.locale,
      })
      .returning({ id: lead.id });
    req.log.info({ leadId: row?.id }, 'lead stored');
    return reply.code(201).send({ ok: true });
  });
}
