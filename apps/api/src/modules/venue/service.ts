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
import { hashToken, newToken } from '../../lib/tokens.ts';
import { DEMO_ETA_SECONDS, DemoError, type DemoOrderRow } from '../demo/service.ts';

export type VenueRow = typeof demoVenue.$inferSelect;

const OPEN: DemoStatus[] = ['waiting', 'preparing', 'ready'];
const SLUG_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const pick = (alphabet: string, n: number) =>
  Array.from({ length: n }, () => alphabet[randomInt(alphabet.length)]).join('');

/** Demo branches keep Istanbul time (UTC+3 all year) and close the day at 05:00 (spec 05). */
const ZONE_OFFSET_HOURS = 3;
const DAY_CUTOFF_HOURS = 5;
export const businessDayOf = (ms: number) =>
  new Date(ms + (ZONE_OFFSET_HOURS - DAY_CUTOFF_HOURS) * 3_600_000).toISOString().slice(0, 10);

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
  ) {}

  today() {
    return businessDayOf(this.now());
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
    return and(eq(demoOrder.venueId, venue.id), eq(demoOrder.businessDay, this.today()));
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
  async createOrder(venue: VenueRow, typed?: number) {
    for (let attempt = 0; ; attempt++) {
      const number = typed ?? (await this.nextFree(venue));
      const guestToken = newToken();
      const staffToken = newToken();
      try {
        const [row] = await this.db
          .insert(demoOrder)
          .values({
            number,
            guestTokenHash: hashToken(guestToken),
            staffTokenHash: hashToken(staffToken),
            etaSeconds: DEMO_ETA_SECONDS,
            locale: venue.locale,
            expiresAt: venue.expiresAt,
            venueId: venue.id,
            businessDay: this.today(),
            checkCode: pick(CHECK_CODE_ALPHABET, 2),
            numberSource: typed ? 'typed' : 'issued',
          })
          .returning();
        if (!row) throw new Error('insert failed');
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
    };
  }

  /** Today's orders, newest first. */
  async state(venue: VenueRow): Promise<CounterState> {
    const rows = await this.db
      .select()
      .from(demoOrder)
      .where(this.todays(venue))
      .orderBy(desc(demoOrder.createdAt))
      .limit(300);
    return {
      slug: venue.slug,
      policy: venue.typedNumberPolicy as TypedNumberPolicy,
      businessDay: this.today(),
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
    const today = this.today();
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
