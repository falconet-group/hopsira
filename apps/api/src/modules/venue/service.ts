// The counter QR flow (spec 03 §1.2, spec 05 §4, spec 12 §5): one QR per branch, the guest types
// the order number. Lives on throwaway demo branches for now; orders are ordinary demo orders,
// so the waiting page, the Ready alert, games and the stamp card work unchanged.
import { randomInt } from 'node:crypto';
import { and, desc, eq, gt, inArray, lt } from 'drizzle-orm';
import {
  CHECK_CODE_ALPHABET,
  ORDER_NUMBER_MAX,
  type CounterOrder,
  type CounterState,
  type DemoStatus,
  type Locale,
  type TypedNumberPolicy,
} from '@hopsira/contracts';
import { demoGuestSession, demoOrder, demoVenue, type Db } from '@hopsira/db';
import { businessDayOf } from '../../lib/business-day.ts';
import type { Bus } from '../../lib/bus.ts';
import { hashToken, newToken } from '../../lib/tokens.ts';
import type { DayStats } from '../cashier/stats.ts';
import { DemoError, venueChannel, type DemoOrderRow } from '../demo/service.ts';

export { businessDayOf };

export type VenueRow = typeof demoVenue.$inferSelect;

const OPEN: DemoStatus[] = ['waiting', 'preparing', 'ready'];
const SLUG_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const pick = (alphabet: string, n: number) =>
  Array.from({ length: n }, () => alphabet[randomInt(alphabet.length)]).join('');

/** What "Yeni sipariş", the cashier panel and the printer intake may set on a new order. */
export interface NewOrder {
  /** A number typed by the cashier or read from the receipt; left out, Hopsira gives the next one. */
  number?: number;
  source?: 'issued' | 'typed' | 'printer';
  note?: string | null;
  etaSeconds?: number;
  externalRef?: string | null;
}

/** Orders of a real cafe are kept this long; the saved daily totals stay (docs/03 §3.6). */
export const CAFE_ORDER_RETENTION_DAYS = 30;

export const normalizeCode = (code: string | undefined) => (code ?? '').trim().toUpperCase();

const isUniqueViolation = (e: unknown): boolean => {
  for (let x = e as { code?: string; cause?: unknown } | undefined, i = 0; x && i < 4; x = x.cause as typeof x, i++) {
    if (x.code === '23505') return true;
  }
  return false;
};

export class VenueService {
  constructor(
    private db: Db,
    private ttlHours: number,
    /** Tests move this clock to the next business day. */
    private now: () => number = Date.now,
    private stats?: DayStats,
    private bus?: Bus,
  ) {}

  /** The venue's business day right now: its own time zone and rollover hour (demo: 05:00 Istanbul). */
  today(venue: Pick<VenueRow, 'timezone' | 'dayCutoffMinutes'>) {
    return businessDayOf(this.now(), venue.timezone, venue.dayCutoffMinutes);
  }

  /** Tell every open cashier panel of this venue that something changed. */
  notify(venueId: string) {
    this.bus?.publish(venueChannel(venueId), { changed: true });
  }

  async create(locale: Locale, checkCode: boolean) {
    const staffToken = newToken();
    const [venue] = await this.db
      .insert(demoVenue)
      .values({
        slug: `demo-${pick(SLUG_ALPHABET, 8)}`,
        staffTokenHash: hashToken(staffToken),
        typedNumberPolicy: checkCode ? 'with_code' : 'number_only',
        locale,
        expiresAt: new Date(Date.now() + this.ttlHours * 3_600_000),
      })
      .returning();
    if (!venue) throw new Error('insert failed');
    return { venue, staffToken };
  }

  private async one(where: ReturnType<typeof eq>): Promise<VenueRow> {
    const [venue] = await this.db
      .select()
      .from(demoVenue)
      .where(and(where, gt(demoVenue.expiresAt, new Date())))
      .limit(1);
    if (!venue) throw new DemoError('not_found', 404);
    return venue;
  }

  bySlug = (slug: string) => this.one(eq(demoVenue.slug, slug));
  byStaffToken = (token: string) => this.one(eq(demoVenue.staffTokenHash, hashToken(token)));

  async setPolicy(venue: VenueRow, policy: TypedNumberPolicy): Promise<VenueRow> {
    const [next] = await this.db
      .update(demoVenue)
      .set({ typedNumberPolicy: policy })
      .where(eq(demoVenue.id, venue.id))
      .returning();
    return next ?? venue;
  }

  private todays(venue: VenueRow) {
    return and(eq(demoOrder.venueId, venue.id), eq(demoOrder.businessDay, this.today(venue)));
  }

  /** The number after the last one given today, skipping numbers still open; wraps 999 → 1. */
  private async nextFree(venue: VenueRow): Promise<number> {
    const [last] = await this.db
      .select({ number: demoOrder.number })
      .from(demoOrder)
      .where(this.todays(venue))
      .orderBy(desc(demoOrder.createdAt), desc(demoOrder.number))
      .limit(1);
    const open = new Set(
      (
        await this.db
          .select({ number: demoOrder.number })
          .from(demoOrder)
          .where(and(this.todays(venue), inArray(demoOrder.status, OPEN)))
      ).map((r) => r.number),
    );
    let n = last ? last.number : 0;
    for (let i = 0; i < ORDER_NUMBER_MAX; i++) {
      n = (n % ORDER_NUMBER_MAX) + 1;
      if (!open.has(n)) return n;
    }
    throw new DemoError('numbers_full', 409);
  }

  /** "Yeni sipariş": the next free number, or the one the cashier typed from the till receipt. */
  async createOrder(venue: VenueRow, input: NewOrder = {}) {
    const typed = input.number;
    const source = input.source ?? (typed ? 'typed' : 'issued');
    for (let attempt = 0; ; attempt++) {
      const number = typed ?? (await this.nextFree(venue));
      const guestToken = newToken();
      const staffToken = newToken();
      const businessDay = this.today(venue);
      const nowMs = this.now();
      try {
        // The order and the day's saved total change together or not at all.
        const row = await this.db.transaction(async (tx) => {
          const [o] = await tx
            .insert(demoOrder)
            .values({
              number,
              guestTokenHash: hashToken(guestToken),
              staffTokenHash: hashToken(staffToken),
              etaSeconds: input.etaSeconds ?? venue.defaultPrepSeconds,
              locale: venue.locale,
              expiresAt:
                venue.kind === 'cafe' ? new Date(Date.now() + CAFE_ORDER_RETENTION_DAYS * 86_400_000) : venue.expiresAt,
              venueId: venue.id,
              businessDay,
              checkCode: pick(CHECK_CODE_ALPHABET, 2),
              numberSource: source,
              note: input.note?.trim() || null,
              externalRef: input.externalRef ?? null,
            })
            .returning();
          if (!o) throw new Error('insert failed');
          await this.stats?.recordCreated(tx, venue, businessDay, source, nowMs);
          return o;
        });
        this.notify(venue.id);
        return { row, guestToken, staffToken };
      } catch (e) {
        // The database refuses a number that is still open today (two tills at the same moment).
        if (!isUniqueViolation(e)) throw e;
        if (typed) throw new DemoError('number_open', 409);
        if (attempt >= 4) throw new DemoError('conflict', 409);
      }
    }
  }

  toCounterOrder(venue: VenueRow, row: DemoOrderRow): CounterOrder {
    return {
      orderId: row.id,
      number: row.number,
      checkCode: venue.typedNumberPolicy === 'with_code' ? row.checkCode : null,
      status: row.status as DemoStatus,
      typed: row.numberSource === 'typed',
      acknowledgedAt: row.acknowledgedAt ? row.acknowledgedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
      source: (row.numberSource ?? 'issued') as 'issued' | 'typed' | 'printer',
      note: row.note,
      etaAt: new Date(row.createdAt.getTime() + row.etaSeconds * 1000).toISOString(),
      readyAt: row.readyAt ? row.readyAt.toISOString() : null,
      rungAt: row.rungAt ? row.rungAt.toISOString() : null,
    };
  }

  /** Today's orders, newest first. */
  async todaysOrders(venue: VenueRow, limit = 300): Promise<DemoOrderRow[]> {
    return this.db.select().from(demoOrder).where(this.todays(venue)).orderBy(desc(demoOrder.createdAt)).limit(limit);
  }

  /** The order a print job already made (same agent id), if any. */
  async byExternalRef(venue: VenueRow, externalRef: string): Promise<DemoOrderRow | null> {
    const [row] = await this.db
      .select()
      .from(demoOrder)
      .where(and(eq(demoOrder.venueId, venue.id), eq(demoOrder.externalRef, externalRef)))
      .limit(1);
    return row ?? null;
  }

  /** Today's open order with this number, if any. */
  async openByNumber(venue: VenueRow, number: number): Promise<DemoOrderRow | null> {
    const [row] = await this.db
      .select()
      .from(demoOrder)
      .where(and(this.todays(venue), eq(demoOrder.number, number), inArray(demoOrder.status, OPEN)))
      .limit(1);
    return row ?? null;
  }

  async state(venue: VenueRow): Promise<CounterState> {
    const rows = await this.todaysOrders(venue);
    return {
      slug: venue.slug,
      policy: venue.typedNumberPolicy as TypedNumberPolicy,
      businessDay: this.today(venue),
      expiresAt: venue.expiresAt.toISOString(),
      orders: rows.map((r) => this.toCounterOrder(venue, r)),
    };
  }

  async orderOf(venue: VenueRow, orderId: string): Promise<DemoOrderRow> {
    const [row] = await this.db
      .select()
      .from(demoOrder)
      .where(and(eq(demoOrder.id, orderId), eq(demoOrder.venueId, venue.id)))
      .limit(1);
    if (!row) throw new DemoError('not_found', 404);
    return row;
  }

  /** The guest typed a number at the counter QR. Only today's open orders open a session.
   *  A wrong number and a wrong check code give the same answer, so a guesser learns nothing. */
  async lookup(venue: VenueRow, number: number, code?: string) {
    const withCode = venue.typedNumberPolicy === 'with_code';
    const rows = (
      await this.db
        .select()
        .from(demoOrder)
        .where(and(eq(demoOrder.venueId, venue.id), eq(demoOrder.number, number)))
        .orderBy(desc(demoOrder.createdAt))
        .limit(50)
    ).filter((r) => !withCode || r.checkCode === normalizeCode(code));
    const today = this.today(venue);
    const open = rows.find((r) => r.businessDay === today && OPEN.includes(r.status as DemoStatus));
    if (!open) {
      if (rows.some((r) => r.businessDay === today)) throw new DemoError('collected', 410);
      if (rows.length > 0) throw new DemoError('other_day', 410);
      throw new DemoError('not_found', 404);
    }
    const guestToken = newToken();
    await this.db
      .insert(demoGuestSession)
      .values({ tokenHash: hashToken(guestToken), orderId: open.id, verified: withCode });
    return { guestToken, reduced: !withCode };
  }

  /** Delete expired demo branches; their orders and guest sessions go with them. */
  async purgeExpired(): Promise<void> {
    await this.db.delete(demoVenue).where(lt(demoVenue.expiresAt, new Date()));
  }
}
