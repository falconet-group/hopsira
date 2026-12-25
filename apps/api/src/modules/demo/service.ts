// Demo sandbox orders: a real order lifecycle on a throwaway "demo branch".
// Every change commits to the database first (order row + event row in one transaction),
// then publishes on the bus, so a reconnecting page can replay what it missed by `seq`.
import { and, asc, eq, gt, inArray, isNotNull, isNull, lte, lt, sql } from 'drizzle-orm';
import {
  DEMO_TRANSITIONS,
  type DemoOrderState,
  type DemoStatus,
  type Locale,
  type OrderEvent,
  type OrderEventType,
} from '@hopsira/contracts';
import { demoGuestSession, demoOrder, demoOrderEvent, type Db } from '@hopsira/db';
import type { Bus } from '../../lib/bus.ts';
import { demoNumber, hashToken, newToken } from '../../lib/tokens.ts';

export type DemoOrderRow = typeof demoOrder.$inferSelect;
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

export const DEMO_ETA_SECONDS = 180;
export const DEMO_PICKUP_POINT = 'Bar';

/** The demo sandbox is one venue with one branch; games match demo guests only with each other. */
export const DEMO_VENUE = { restaurantId: 'hopsira-demo', branchId: 'hopsira-demo' } as const;

export class DemoError extends Error {
  constructor(
    public code:
      | 'not_found'
      | 'invalid_transition'
      | 'conflict'
      | 'not_ready'
      | 'reduced'
      | 'number_open'
      | 'numbers_full'
      | 'collected'
      | 'other_day'
      | 'unauthorized'
      | 'no_number'
      | 'too_soon',
    public status: number,
  ) {
    super(code);
  }
}

export const orderChannel = (orderId: string) => `order:${orderId}`;
/** Every change to a venue's orders is announced here for its open cashier panels. */
export const venueChannel = (venueId: string) => `venue:${venueId}`;

/** Staff may ring a guest again this often at most. */
export const RING_AGAIN_MIN_MS = 10_000;

export class DemoService {
  /** Open guest pages per order, for the staff screen's "guest page open" line. */
  private presence = new Map<string, number>();

  constructor(
    private db: Db,
    private bus: Bus,
    private ttlMinutes: number,
    private reviewUrl: string | null = null,
    /** Runs inside the transaction of every status change (the stamp card earns its stamp here). */
    private onStatusTx: (tx: Tx, orderId: string, status: string) => Promise<void> = async () => {},
  ) {}

  async create(locale: Locale) {
    const guestToken = newToken();
    const staffToken = newToken();
    const expiresAt = new Date(Date.now() + this.ttlMinutes * 60_000);
    const [row] = await this.db
      .insert(demoOrder)
      .values({
        number: demoNumber(),
        guestTokenHash: hashToken(guestToken),
        staffTokenHash: hashToken(staffToken),
        etaSeconds: DEMO_ETA_SECONDS,
        locale,
        expiresAt,
      })
      .returning();
    if (!row) throw new Error('insert failed');
    return { row, guestToken, staffToken };
  }

  async find(role: 'guest' | 'staff', token: string): Promise<DemoOrderRow> {
    if (role === 'guest') return (await this.findGuest(token)).row;
    const [row] = await this.db
      .select()
      .from(demoOrder)
      .where(and(eq(demoOrder.staffTokenHash, hashToken(token)), gt(demoOrder.expiresAt, new Date())))
      .limit(1);
    if (!row) throw new DemoError('not_found', 404);
    return row;
  }

  /** A guest reaches an order by its own QR token (verified), or by a session opened from the
   *  counter QR by typing the number. A number-only session is not verified: it may only watch. */
  async findGuest(token: string): Promise<{ row: DemoOrderRow; verified: boolean }> {
    const hash = hashToken(token);
    const alive = gt(demoOrder.expiresAt, new Date());
    const [own] = await this.db.select().from(demoOrder).where(and(eq(demoOrder.guestTokenHash, hash), alive)).limit(1);
    if (own) return { row: own, verified: true };
    const [typed] = await this.db
      .select({ row: demoOrder, verified: demoGuestSession.verified })
      .from(demoGuestSession)
      .innerJoin(demoOrder, eq(demoOrder.id, demoGuestSession.orderId))
      .where(and(eq(demoGuestSession.tokenHash, hash), alive))
      .limit(1);
    if (!typed) throw new DemoError('not_found', 404);
    return typed;
  }

  toState(row: DemoOrderRow, withPresence = false): DemoOrderState {
    const iso = (d: Date | null) => (d ? d.toISOString() : null);
    return {
      orderId: row.id,
      number: row.number,
      status: row.status as DemoStatus,
      seq: row.seq,
      etaSeconds: row.etaSeconds,
      createdAt: row.createdAt.toISOString(),
      readyAt: iso(row.readyAt),
      scheduledReadyAt: iso(row.scheduledReadyAt),
      acknowledgedAt: iso(row.acknowledgedAt),
      rungAt: iso(row.rungAt),
      expiresAt: row.expiresAt.toISOString(),
      pickupPoint: DEMO_PICKUP_POINT,
      reviewUrl: this.reviewUrl,
      ...(withPresence ? { guestsOnline: this.presence.get(row.id) ?? 0 } : {}),
    };
  }

  /** Staff action. `delaySeconds` on Ready schedules it instead (single-phone testing). */
  async setStatus(row: DemoOrderRow, next: DemoStatus, delaySeconds = 0): Promise<DemoOrderRow> {
    const current = row.status as DemoStatus;
    if (!DEMO_TRANSITIONS[current].includes(next)) throw new DemoError('invalid_transition', 409);
    if (next === 'ready' && delaySeconds > 0) {
      const at = new Date(Date.now() + delaySeconds * 1000);
      return this.mutate(row.id, current, { scheduledReadyAt: at }, 'order.scheduled');
    }
    const now = new Date();
    const changes: Partial<typeof demoOrder.$inferInsert> = { status: next };
    if (next === 'ready') Object.assign(changes, { readyAt: now, scheduledReadyAt: null });
    if (next === 'completed') changes.completedAt = now;
    return this.mutate(row.id, current, changes, 'order.status');
  }

  /** Staff moved the estimated ready time ("+5 dk", "Süre ayarla"). Only before Ready. */
  async setEta(row: DemoOrderRow, etaAt: Date): Promise<DemoOrderRow> {
    if (row.status !== 'waiting' && row.status !== 'preparing') throw new DemoError('invalid_transition', 409);
    const etaSeconds = Math.max(1, Math.round((etaAt.getTime() - row.createdAt.getTime()) / 1000));
    return this.mutate(row.id, row.status, { etaSeconds }, 'order.eta');
  }

  /** Staff rings the guest again: the order is Ready and nobody came. Clears an earlier
   *  "Geliyorum", so the Ready card and the sound return on the guest's phone. */
  async ringAgain(row: DemoOrderRow): Promise<DemoOrderRow> {
    if (row.status !== 'ready') throw new DemoError('not_ready', 409);
    const last = (row.rungAt ?? row.readyAt)?.getTime() ?? 0;
    if (Date.now() - last < RING_AGAIN_MIN_MS) throw new DemoError('too_soon', 409);
    return this.mutate(row.id, 'ready', { rungAt: new Date(), acknowledgedAt: null }, 'order.ring');
  }

  /** Guest pressed "Geliyorum" on the Ready screen. */
  async acknowledge(row: DemoOrderRow): Promise<DemoOrderRow> {
    if (row.status !== 'ready') throw new DemoError('not_ready', 409);
    if (row.acknowledgedAt) return row;
    return this.mutate(row.id, 'ready', { acknowledgedAt: new Date() }, 'order.acknowledged', true);
  }

  private async mutate(
    id: string,
    expectedStatus: string,
    changes: Partial<typeof demoOrder.$inferInsert>,
    type: OrderEventType,
    requireUnacknowledged = false,
  ): Promise<DemoOrderRow> {
    const updated = await this.db.transaction(async (tx) => {
      const where = [eq(demoOrder.id, id), eq(demoOrder.status, expectedStatus)];
      if (requireUnacknowledged) where.push(isNull(demoOrder.acknowledgedAt));
      const [o] = await tx
        .update(demoOrder)
        .set({ ...changes, seq: sql`${demoOrder.seq} + 1` })
        .where(and(...where))
        .returning();
      if (!o) throw new DemoError('conflict', 409);
      if (changes.status) await this.onStatusTx(tx, o.id, o.status);
      await tx
        .insert(demoOrderEvent)
        .values({ orderId: o.id, seq: o.seq, type, data: this.toState(o) });
      return o;
    });
    const event: OrderEvent = { seq: updated.seq, type, state: this.toState(updated) };
    this.bus.publish(orderChannel(id), event);
    if (updated.venueId) this.bus.publish(venueChannel(updated.venueId), { changed: true });
    return updated;
  }

  async eventsAfter(orderId: string, afterSeq: number): Promise<OrderEvent[]> {
    const rows = await this.db
      .select()
      .from(demoOrderEvent)
      .where(and(eq(demoOrderEvent.orderId, orderId), gt(demoOrderEvent.seq, afterSeq)))
      .orderBy(asc(demoOrderEvent.seq));
    return rows.map((r) => ({
      seq: r.seq,
      type: r.type as OrderEventType,
      state: r.data as DemoOrderState,
    }));
  }

  guestJoined(orderId: string) {
    this.presence.set(orderId, (this.presence.get(orderId) ?? 0) + 1);
    this.bus.publish(orderChannel(orderId), { presence: this.presence.get(orderId) });
  }

  guestLeft(orderId: string) {
    const n = Math.max(0, (this.presence.get(orderId) ?? 1) - 1);
    if (n === 0) this.presence.delete(orderId);
    else this.presence.set(orderId, n);
    this.bus.publish(orderChannel(orderId), { presence: n });
  }

  /** Fire scheduled Ready changes that are due. Runs every second. */
  async runDue(): Promise<number> {
    const due = await this.db
      .select()
      .from(demoOrder)
      .where(
        and(
          isNotNull(demoOrder.scheduledReadyAt),
          lte(demoOrder.scheduledReadyAt, new Date()),
          inArray(demoOrder.status, ['waiting', 'preparing']),
        ),
      );
    let fired = 0;
    for (const row of due) {
      try {
        await this.setStatus(row, 'ready');
        fired++;
      } catch (e) {
        if (!(e instanceof DemoError)) throw e; // someone pressed Ready by hand meanwhile
      }
    }
    return fired;
  }

  /** Delete expired sandbox orders (events cascade). */
  async purgeExpired(): Promise<void> {
    await this.db.delete(demoOrder).where(lt(demoOrder.expiresAt, new Date()));
  }
}
