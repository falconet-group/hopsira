// Saved daily totals (one row per cafe and business day). Written in the same transaction as the
// order change they count, so the number on the panel and the monthly report never drift from
// the orders. Orders are deleted after their retention time; these rows stay.
import { and, asc, eq, gte, lte } from 'drizzle-orm';
import type { DayTotal } from '@hopsira/contracts';
import { demoOrder, demoVenue, venueDayTotal, type Db } from '@hopsira/db';
import { localHour } from '../../lib/business-day.ts';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export type DayRow = typeof venueDayTotal.$inferSelect;

const emptyHours = () => Array.from({ length: 24 }, () => 0);

export const toDayTotal = (businessDay: string, r?: DayRow): DayTotal => ({
  businessDay,
  orders: r?.orders ?? 0,
  manual: r?.manual ?? 0,
  printer: r?.printer ?? 0,
  readyCount: r?.readyCount ?? 0,
  avgWaitSeconds: r && r.readyCount > 0 ? Math.round(r.waitSeconds / r.readyCount) : null,
  hourly: r?.hourly ?? emptyHours(),
});

export class DayStats {
  constructor(private db: Db) {}

  /** Lock (creating if needed) the day's row inside `tx`. */
  private async lock(tx: Tx, venueId: string, businessDay: string): Promise<DayRow> {
    await tx.insert(venueDayTotal).values({ venueId, businessDay, hourly: emptyHours() }).onConflictDoNothing();
    const [row] = await tx
      .select()
      .from(venueDayTotal)
      .where(and(eq(venueDayTotal.venueId, venueId), eq(venueDayTotal.businessDay, businessDay)))
      .for('update');
    if (!row) throw new Error('day total row missing');
    return row;
  }

  /** A new order: +1 on the day, on its source and on its hour. */
  async recordCreated(
    tx: Tx,
    venue: { id: string; timezone: string },
    businessDay: string,
    source: string,
    atMs: number,
  ): Promise<void> {
    const row = await this.lock(tx, venue.id, businessDay);
    const hourly = [...row.hourly];
    const h = localHour(atMs, venue.timezone);
    hourly[h] = (hourly[h] ?? 0) + 1;
    await tx
      .update(venueDayTotal)
      .set({
        orders: row.orders + 1,
        manual: row.manual + (source === 'printer' ? 0 : 1),
        printer: row.printer + (source === 'printer' ? 1 : 0),
        hourly,
      })
      .where(and(eq(venueDayTotal.venueId, venue.id), eq(venueDayTotal.businessDay, businessDay)));
  }

  /** Runs inside the transaction of every status change: Ready adds the order's wait to its day. */
  async onOrderStatus(tx: Tx, orderId: string, status: string): Promise<void> {
    if (status !== 'ready') return;
    const [o] = await tx.select().from(demoOrder).where(eq(demoOrder.id, orderId)).limit(1);
    if (!o?.venueId || !o.businessDay || !o.readyAt) return;
    const row = await this.lock(tx, o.venueId, o.businessDay);
    const wait = Math.max(0, Math.round((o.readyAt.getTime() - o.createdAt.getTime()) / 1000));
    await tx
      .update(venueDayTotal)
      .set({ readyCount: row.readyCount + 1, waitSeconds: row.waitSeconds + wait })
      .where(and(eq(venueDayTotal.venueId, o.venueId), eq(venueDayTotal.businessDay, o.businessDay)));
  }

  async day(venueId: string, businessDay: string): Promise<DayTotal> {
    const [row] = await this.db
      .select()
      .from(venueDayTotal)
      .where(and(eq(venueDayTotal.venueId, venueId), eq(venueDayTotal.businessDay, businessDay)))
      .limit(1);
    return toDayTotal(businessDay, row);
  }

  /** Saved days from `from` to `to` (inclusive), oldest first. Days without orders have no row. */
  async range(venueId: string, from: string, to: string): Promise<DayRow[]> {
    return this.db
      .select()
      .from(venueDayTotal)
      .where(and(eq(venueDayTotal.venueId, venueId), gte(venueDayTotal.businessDay, from), lte(venueDayTotal.businessDay, to)))
      .orderBy(asc(venueDayTotal.businessDay));
  }

  cafes() {
    return this.db.select().from(demoVenue).where(eq(demoVenue.kind, 'cafe'));
  }
}
