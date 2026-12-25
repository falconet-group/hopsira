// Hopsira's own routes and the printer intake. There is no owner dashboard or sign-up yet, so a
// cafe is created by Hopsira with HOPSIRA_ADMIN_KEY (scripts/cafe.mjs). Without that key in the
// environment these admin routes do not exist.
import { timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { CAFE_PIN, CreateCafeRequest, IntakeReceiptRequest, NOTE_MAX, ORDER_NUMBER_MAX } from '@hopsira/contracts';
import { isMonth, monthOf, previousMonth } from '../../lib/business-day.ts';
import type { RateLimiter } from '../../lib/rate-limit.ts';
import { tooMany } from '../demo/routes.ts';
import { DemoError } from '../demo/service.ts';
import type { VenueService } from '../venue/service.ts';
import { decodeReceipt, readOrderNumber } from './intake.ts';
import type { MonthlyReports } from './report.ts';
import type { CashierService } from './service.ts';

interface Deps {
  venues: VenueService;
  cashier: CashierService;
  reports: MonthlyReports;
  limiter: RateLimiter;
  adminKey: string | null;
}

const bearer = (req: FastifyRequest) => /^Bearer (.+)$/.exec(String(req.headers.authorization ?? ''))?.[1] ?? null;
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const Slug = z.object({ slug: z.string().regex(/^[a-z0-9-]{3,40}$/) });

export async function adminRoutes(app: FastifyInstance, { venues, cashier, reports, limiter, adminKey }: Deps) {
  /** The print-capture agent on the till PC posts every print job here (docs/cashier-panel.md §4). */
  app.post('/intake/:slug/receipts', async (req, reply) => {
    const p = Slug.safeParse(req.params);
    if (!p.success) throw new DemoError('not_found', 404);
    const bad = limiter.peek(`intake-bad:${req.ip}`, 20, 60_000);
    if (!bad.ok) return tooMany(reply, bad.retryAfterSeconds);
    const venue = await cashier.bySlug(p.data.slug).catch(() => null);
    if (!venue || !cashier.intakeAllowed(venue, bearer(req))) {
      limiter.hit(`intake-bad:${req.ip}`, 20, 60_000);
      throw new DemoError('unauthorized', 401);
    }
    const r = limiter.hit(`intake:${venue.id}`, 600, 60_000);
    if (!r.ok) return tooMany(reply, r.retryAfterSeconds);
    const body = IntakeReceiptRequest.parse(req.body);

    // The same print job again (the agent retried): answer with the order it already made.
    if (body.externalId) {
      const seen = await venues.byExternalRef(venue, body.externalId);
      if (seen) return { order: venues.toCounterOrder(venue, seen), duplicate: true };
    }
    const text = body.text ?? (body.rawBase64 ? decodeReceipt(body.rawBase64, body.encoding) : '');
    const read = body.number === undefined ? readOrderNumber(text, venue.receiptPattern) : null;
    const number = body.number ?? read?.number ?? null;
    // Not an order receipt (a Z report, a slip printed as an image): nothing to add.
    if (number === null) throw new DemoError('no_number', 422);
    if (number < 1 || number > ORDER_NUMBER_MAX) throw new DemoError('no_number', 422);
    // The same receipt printed twice: the number is still open, so it is the same order.
    const open = await venues.openByNumber(venue, number);
    if (open) return { order: venues.toCounterOrder(venue, open), duplicate: true };
    // The receipt printed a prefix or zeros ("A-057"): the order is 57, and the note keeps what was printed.
    const note = read?.printedAs ? [`Fişte: ${read.printedAs}`, body.note].filter(Boolean).join(' · ').slice(0, NOTE_MAX) : body.note;
    try {
      const { row } = await venues.createOrder(venue, { number, source: 'printer', note, externalRef: body.externalId });
      await cashier.markIntake(venue);
      return reply.code(201).send({ order: venues.toCounterOrder(venue, row), duplicate: false });
    } catch (e) {
      // Two posts of one receipt at the same moment: the second finds the first's order.
      if (e instanceof DemoError && e.code === 'number_open') {
        const now = await venues.openByNumber(venue, number);
        if (now) return { order: venues.toCounterOrder(venue, now), duplicate: true };
      }
      throw e;
    }
  });

  if (!adminKey) return;
  const admin = (req: FastifyRequest) => {
    const key = bearer(req);
    if (!key || !same(key, adminKey)) throw new DemoError('unauthorized', 401);
  };

  app.post('/admin/cafes', async (req, reply) => {
    admin(req);
    const body = CreateCafeRequest.parse(req.body);
    const { venue, pin, intakeKey } = await cashier.createCafe(body);
    return reply.code(201).send({ slug: venue.slug, name: venue.name, pin, intakeKey, panelPath: `/kasa/${venue.slug}`, guestPath: `/v/${venue.slug}` });
  });

  app.post('/admin/cafes/:slug/pin', async (req) => {
    admin(req);
    const venue = await cashier.bySlug(Slug.parse(req.params).slug);
    const body = z.object({ pin: z.string().regex(CAFE_PIN).optional() }).parse(req.body ?? {});
    return { slug: venue.slug, pin: await cashier.resetPin(venue, body.pin) };
  });

  /** Run the monthly report by hand: one cafe and month (default: last month), or every cafe that is due. */
  app.post('/admin/reports/monthly/run', async (req) => {
    admin(req);
    const body = z
      .object({ slug: z.string().optional(), month: z.string().refine(isMonth).optional(), force: z.boolean().default(false) })
      .parse(req.body ?? {});
    if (!body.slug) return { ran: await reports.runDue() };
    const venue = await cashier.bySlug(body.slug);
    const month = body.month ?? previousMonth(monthOf(venues.today(venue)));
    const r = await reports.run(venue, month, body.force);
    return { slug: venue.slug, month, sent: r.sent, sentTo: r.sentTo, error: r.error, report: r.report };
  });
}
